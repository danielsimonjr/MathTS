import { describe, it, expect } from 'vitest';
import {
  DenseMatrix as NativeDense,
  SparseMatrix as NativeSparse,
} from '@danielsimonjr/mathts-matrix';
import { Fraction } from '@danielsimonjr/mathts-core';
import {
  bignumber,
  complex,
  deepEqual,
  fraction,
  lcm,
  matrix,
  reviver,
  sparse,
} from '../../../src/index.js';

/**
 * #1860 (native parity work package 9): the class members of mathjs matrices and Fractions on
 * the functions side. `columns()` of a dense matrix; the JSON round trip of dense and sparse
 * matrices of every value type through `reviver`; the `datatype` in the JSON; and `lcm` of
 * functions, the native form of mathjs `Fraction#lcm`.
 */
interface ColumnsMatrix {
  columns(): Array<{ size(): number[]; toArray(): unknown; datatype(): string | undefined }>;
  create(data: unknown[][], datatype?: string): ColumnsMatrix;
  toJSON(): Record<string, unknown>;
}

describe('DenseMatrix#columns (#1860)', () => {
  it('returns the columns of a 2-D matrix as n x 1 matrices', () => {
    const m = matrix([
      [1, 2, 3],
      [4, 5, 6],
    ]) as unknown as ColumnsMatrix;
    const cols = m.columns();
    expect(cols.length).toBe(3);
    expect(cols.map((c) => c.size())).toEqual([
      [2, 1],
      [2, 1],
      [2, 1],
    ]);
    expect(cols.map((c) => c.toArray())).toEqual([
      [[1], [4]],
      [[2], [5]],
      [[3], [6]],
    ]);
  });

  it('keeps the datatype and copies the values', () => {
    const m = (matrix([[1, 2]]) as unknown as ColumnsMatrix).create([[1, 2]], 'number');
    const [first] = m.columns();
    expect(first.datatype()).toBe('number');
    const data = [[fraction(1, 3)]];
    const f = matrix(data) as unknown as ColumnsMatrix;
    const [col] = f.columns();
    expect(deepEqual(col.toArray(), [[fraction(1, 3)]])).toBe(true);
  });

  it('throws for a matrix that is not 2-D, as mathjs does', () => {
    expect(() => (matrix([1, 2]) as unknown as ColumnsMatrix).columns()).toThrow(TypeError);
  });
});

describe('matrix JSON round trip through reviver (#1860)', () => {
  const cases: Record<string, unknown> = {
    'dense numbers': matrix([
      [1, -2.5],
      [0, 1e-300],
    ]),
    'dense BigNumbers': matrix([[bignumber('0.1'), bignumber('12345678901234567890.5')]]),
    'dense Fractions': matrix([[fraction(1, 3), fraction(-7, 2)]]),
    'dense Complex': matrix([[complex(1, 2), complex(0, -1)]]),
    'sparse numbers': sparse([
      [1, 0],
      [0, 2],
    ]),
    'sparse BigNumbers': sparse([[bignumber('0.1'), 0]]),
    'sparse Fractions': sparse([[0, fraction(2, 3)]]),
    'sparse Complex': sparse([[complex(1, 2), 0]]),
  };
  for (const [name, m] of Object.entries(cases)) {
    it(`${name} revive equal`, () => {
      const back = JSON.parse(JSON.stringify(m), reviver) as unknown;
      expect(back?.constructor).toBe((m as object).constructor);
      expect(deepEqual(back, m)).toBe(true);
    });
  }

  it('the JSON of a matrix with a datatype carries it, as mathjs writes it', () => {
    const base = matrix([[1]]) as unknown as ColumnsMatrix;
    expect(base.create([[1, 2]], 'number').toJSON().datatype).toBe('number');
    expect('datatype' in base.toJSON()).toBe(false);
    // The storage-object constructor reads the datatype back, as the mathjs constructor does.
    const Dense = (base as unknown as { constructor: new (d: unknown) => ColumnsMatrix })
      .constructor;
    const revived = new Dense({ data: [[1]], size: [1, 1], datatype: 'number' });
    expect((revived as unknown as { datatype(): unknown }).datatype()).toBe('number');
    const s = sparse([[1, 0]]) as unknown as ColumnsMatrix;
    expect(s.create([[1, 0]], 'number').toJSON().datatype).toBe('number');
  });

  it('the JSON of a matrix-package matrix revives as a functions matrix of the same values', () => {
    const dense = new NativeDense([
      [1, 2],
      [3, 4],
    ]);
    const back = JSON.parse(JSON.stringify(dense), reviver) as unknown;
    expect(deepEqual(back, matrix(dense.toArray()))).toBe(true);
    const sp = NativeSparse.fromDense(dense);
    const backSparse = JSON.parse(JSON.stringify(sp), reviver) as unknown;
    expect(deepEqual(backSparse, sparse(dense.toArray()))).toBe(true);
  });
});

describe('lcm of functions, the native form of mathjs Fraction#lcm (#1860)', () => {
  const exact = (x: unknown): [bigint, bigint] => {
    const f = x as Fraction;
    return [f.numerator, f.denominator];
  };
  it('lcm(a/b, c/d) = lcm(a, c) / gcd(b, d), non-negative', () => {
    expect(exact(lcm(fraction(5, 8), fraction(3, 7)))).toEqual([15n, 1n]); // fraction.js example
    expect(exact(lcm(fraction(1, 6), fraction(-1, 4)))).toEqual([1n, 2n]);
    expect(exact(lcm(fraction(-2, 3), fraction(-4, 9)))).toEqual([4n, 3n]);
  });
  it('lcm with zero is zero', () => {
    expect(exact(lcm(fraction(0), fraction(3, 4)))).toEqual([0n, 1n]);
    expect(exact(lcm(fraction(0), fraction(0)))).toEqual([0n, 1n]);
  });
});
