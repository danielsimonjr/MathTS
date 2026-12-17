/**
 * #1860 integration leftovers of the class-members package:
 * - `matrix(data, format, datatype)` and `matrix(format, datatype)` set the datatype, as the
 *   mathjs 15.3.0 constructors do (oracle values below were read from mathjs 15.3.0);
 * - `rowList()` / `columnList()` of dense and sparse matrices (mathjs `rows()` / `columns()`;
 *   the getters `rows` / `cols` stay counts), `columns()` an alias of `columnList()`;
 * - `zpk2tf`: the exact expansion, and the NaN coefficients of a 2-D (rootless) input.
 */
import { describe, expect, it } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { add, bignumber, matrix, multiply, sparse, sum, zpk2tf } from '../../../src/index.js';

interface Typed {
  datatype(): unknown;
  storage(): string;
  toArray(): unknown;
  size(): number[];
}

// The public signature takes the datatype; a wrong datatype type is tested through this cast.
const make = matrix as unknown as (...args: unknown[]) => Typed;

describe('matrix(data, format, datatype) sets the datatype (mathjs 15.3.0)', () => {
  it.each([
    ['dense', [[1, 2]]],
    ['sparse', [[1, 2]]],
  ] as const)('matrix([[1,2]], %s, number)', (format, data) => {
    const m = make(data, format, 'number');
    expect(m.storage()).toBe(format);
    expect(m.datatype()).toBe('number');
    expect(m.toArray()).toEqual([[1, 2]]);
  });

  it.each(['dense', 'sparse'] as const)(
    'matrix(%s, number) is an empty matrix of that datatype',
    (f) => {
      const m = make(f, 'number');
      expect(m.storage()).toBe(f);
      expect(m.datatype()).toBe('number');
      expect(m.toArray()).toEqual([]);
    }
  );

  it('a matrix argument keeps its datatype unless a datatype is given', () => {
    const dense = make([[1, 2]], 'dense', 'number');
    expect(make(dense).datatype()).toBe('number');
    expect(make(dense, 'sparse').datatype()).toBe('number');
    expect(make(make([[1, 2]], 'sparse', 'number'), 'dense').datatype()).toBe('number');
    expect(make(dense, 'dense', 'string').datatype()).toBe('string');
  });

  it('the public signature takes the datatype', () => {
    const m = matrix([[1, 2]], 'dense', 'number') as unknown as Typed;
    expect(m.datatype()).toBe('number');
  });

  it('a sparse result converts its entries to the datatype; a dense one keeps them (mathjs)', () => {
    const big = bignumber(3);
    const s = make([[big, 0]], 'sparse', 'number') as Typed & { _values: unknown[] };
    expect(s._values).toEqual([3]);
    expect(typeof s._values[0]).toBe('number');
    const d = make([[big, 0]], 'dense', 'number');
    expect((d.toArray() as unknown[][])[0][0]).toBe(big);
    const back = make([[3, 0]], 'sparse', 'BigNumber') as Typed & { _values: unknown[] };
    expect(String(back._values[0])).toBe('3');
    expect(typeof back._values[0]).toBe('object');
  });

  it('no datatype argument leaves it undefined, as before', () => {
    expect(make([[1, 2]]).datatype()).toBeUndefined();
    expect(make([[1, 2]], 'sparse').datatype()).toBeUndefined();
  });

  it('a datatype that is not a string is a TypeError (mathjs rejects it too)', () => {
    expect(() => make([[1, 2]], 'dense', 5)).toThrow(TypeError);
  });

  it('the functions that take a matrix with a datatype still compute the same values', () => {
    // mathjs 15.3.0 also keeps the datatype on add(m, 1); native add does not carry it (a
    // separate gap, not part of the constructor change).
    const m = make([[1, 2]], 'dense', 'number');
    expect((add(m as never, 1) as unknown as Typed).toArray()).toEqual([[2, 3]]);
    const s = make(
      [
        [1, 0],
        [0, 2],
      ],
      'sparse',
      'number'
    );
    expect(sum(s as never)).toBe(3);
    expect((multiply(s as never, 2) as unknown as Typed).toArray()).toEqual([
      [2, 0],
      [0, 4],
    ]);
  });
});

describe('rowList / columnList of dense and sparse matrices', () => {
  type Lists = Typed & {
    rows: number;
    cols: number;
    rowList(): Typed[];
    columnList(): Typed[];
    columns(): Typed[];
  };
  it.each(['dense', 'sparse'] as const)('%s: 1 x n rows and n x 1 columns, datatype kept', (f) => {
    const m = make(
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      f,
      'number'
    ) as Lists;
    expect(m.rows).toBe(2);
    expect(m.cols).toBe(3);
    const rows = m.rowList();
    expect(rows.map((r) => r.size())).toEqual([
      [1, 3],
      [1, 3],
    ]);
    expect(rows.map((r) => r.toArray())).toEqual([[[1, 2, 3]], [[4, 5, 6]]]);
    expect(rows.every((r) => r.storage() === f && r.datatype() === 'number')).toBe(true);
    const cols = m.columnList();
    expect(cols.map((c) => c.toArray())).toEqual([
      [[1], [4]],
      [[2], [5]],
      [[3], [6]],
    ]);
    expect(cols.every((c) => c.storage() === f && c.datatype() === 'number')).toBe(true);
    expect(m.columns().map((c) => c.toArray())).toEqual(cols.map((c) => c.toArray()));
  });

  it('a dense matrix that is not 2-D has no row or column list', () => {
    const v = make([1, 2, 3]) as Lists;
    expect(() => v.rowList()).toThrow(TypeError);
    expect(() => v.columnList()).toThrow(TypeError);
  });

  it('a row of the list is a copy', () => {
    const m = make([[1, 2]]) as Lists & { get(i: number[]): unknown };
    const [row] = m.rowList() as Array<Typed & { set(i: number[], v: unknown): unknown }>;
    row.set([0, 0], 9);
    expect(m.get([0, 0])).toBe(1);
    expect((sparse([[1, 0]]) as unknown as Lists).rowList()[0].toArray()).toEqual([[1, 0]]);
  });
});

describe('zpk2tf of numbers, complex numbers and a 2-D input', () => {
  it('expands the products exactly: (s - 1)(s - 2) and (s + 1)(s + 2)', () => {
    const [num, den] = zpk2tf([1, 2], [-1, -2], 1) as unknown as [Complex[], Complex[]];
    expect(num.map((c) => [c.re, c.im])).toEqual([
      [1, 0],
      [-3, 0],
      [2, 0],
    ]);
    expect(den.map((c) => [c.re, c.im])).toEqual([
      [1, 0],
      [3, 0],
      [2, 0],
    ]);
  });

  it('a 2-D zeros or poles input has no root reading: the coefficients are NaN, not finite', () => {
    // [1, 2] is no complex root; the verdict in native-parity/verdicts.ts explains why native
    // keeps NaN (compat reaches mathjs's Infinity through this path).
    const z = [
      [1, 2],
      [3, 4],
    ];
    const [num, den] = zpk2tf(z as never, z as never) as unknown as [Complex[], Complex[]];
    expect([num[0].re, num[0].im]).toEqual([1, 0]);
    expect(num.slice(1).every((c) => Number.isNaN(c.re) && Number.isNaN(c.im))).toBe(true);
    expect(den.slice(1).every((c) => Number.isNaN(c.re) && Number.isNaN(c.im))).toBe(true);
  });

  it('a complex conjugate pair gives real coefficients', () => {
    const [, den] = zpk2tf([], [new Complex(-1, 1), new Complex(-1, -1)] as never) as unknown as [
      Complex[],
      Complex[],
    ];
    // (s + 1 - i)(s + 1 + i) = s^2 + 2 s + 2
    expect(den.map((c) => [c.re, c.im])).toEqual([
      [1, 0],
      [2, 0],
      [2, 0],
    ]);
  });
});
