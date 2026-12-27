/**
 * Issue #1625, rows 1, 3, 5, 6, 12, 13, 16, 20-23 and 34-37: matrices of expressions. Reduced forms
 * come from SymPy 1.14.0; pseudoinverses, singular values, norms, projectors and square roots from
 * NumPy and SciPy (`symbolic-matrix-1625-ref.py` writes `symbolic-matrix-1625-ref.json`). `Q`, `U`
 * and `V` are not unique, so these are checked by orthogonality and by the product. The shape
 * functions follow the definitions of MATLAB.
 */
import { describe, expect, it } from 'vitest';
import {
  symNorm,
  symNthroot,
  symOrth,
  symPinv,
  symQr,
  symRank,
  symReshape,
  symRref,
  symSort,
  symSqrtm,
  symSvd,
  symTranspose,
  symTril,
  symTriu,
  symVertcat,
} from '../../../../cas/src/domain/index.js';
import { pairOf, wrongType } from '../exact-text.js';
import ref from './symbolic-matrix-1625-ref.json' with { type: 'json' };

type Numbers = readonly (readonly number[])[];
type Entries = (string | number)[][];
const numbers = (A: Entries): number[][] =>
  A.map((r) => r.map((v) => (typeof v === 'number' ? v : pairOf(v, ref.point)[0])));
const transpose = (A: Numbers): number[][] => (A[0] ?? []).map((_, j) => A.map((r) => r[j]));
const times = (A: Numbers, B: Numbers): number[][] =>
  A.map((r) => transpose(B).map((c) => c.reduce((s, v, i) => s + v * r[i], 0)));
const expectClose = (got: Numbers, want: Numbers, digits = 12): void => {
  expect(got.length).toBe(want.length);
  got.forEach((r, i) => r.forEach((v, j) => expect(v).toBeCloseTo(want[i][j], digits)));
};
const identity = (n: number): number[][] =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));

describe('reduced forms and factorizations', () => {
  it.each(ref.rref)('symRref $A', (r) => {
    expect(symRref(r.A as Entries)).toEqual(r.rref);
  });

  it('symRref and symRank of a matrix with symbols', () => {
    expect(
      symRref([
        ['a', 'b'],
        ['c', 'd'],
      ])
    ).toEqual([
      ['1', '0'],
      ['0', '1'],
    ]);
    expect(
      symRref([
        ['a', 'b'],
        ['2*a', '2*b'],
      ])
    ).toEqual([
      ['1', 'b/a'],
      ['0', '0'],
    ]);
    expect(
      symRank([
        ['a', 'b'],
        ['2*a', '2*b'],
      ])
    ).toBe(1);
  });

  it.each(ref.matrices)('symQr, symOrth, symPinv, symSvd and symNorm of $A', (r) => {
    const A = r.A as Entries;
    const N = numbers(A);
    for (const size of ['full', 'econ'] as const) {
      const { Q, R } = symQr(A, size);
      expectClose(times(numbers(Q), numbers(R)), N);
      const n = size === 'full' ? A.length : Math.min(A.length, A[0].length);
      expectClose(times(transpose(numbers(Q)), numbers(Q)), identity(n));
      numbers(R).forEach((row, i) => row.slice(0, i).forEach((v) => expect(v).toBe(0)));
    }
    const B = numbers(symOrth(A));
    expect(B[0]).toHaveLength(r.rank);
    expectClose(times(B, transpose(B)), r.projector);
    expectClose(numbers(symPinv(A)), r.pinv);
    const { values, U, S, V } = symSvd(A);
    const got = values.map((v) => pairOf(v, ref.point)[0]).sort((a, b) => b - a);
    got.forEach((v, i) => expect(v).toBeCloseTo(r.singular[i], 7 + (r.singular[i] > 1e-9 ? 5 : 0)));
    if (U !== null && V !== null) {
      expectClose(times(times(numbers(U), numbers(S)), transpose(numbers(V))), N, 11);
      expectClose(times(transpose(numbers(U)), numbers(U)), identity(values.length), 11);
    }
    const norm = (p: string | number): number => pairOf(symNorm(A, p), ref.point)[0];
    expect(norm(1)).toBeCloseTo(r.norm1, 12);
    expect(norm(2)).toBeCloseTo(r.norm2, 12);
    expect(norm(Infinity)).toBeCloseTo(r.normInf, 12);
    expect(norm('fro')).toBeCloseTo(r.normFro, 12);
  });

  it('symSvd has values without vectors for a square of degree above 2', () => {
    const { values, U, V } = symSvd([
      [1, 1, 0],
      [0, 1, 1],
      [1, 0, 2],
    ]);
    // The squares are the roots of x^3 - 8*x^2 + 14*x - 9, whose product is det^2 = 9.
    const product = values.reduce((p, v) => p * pairOf(v)[0], 1);
    expect(product).toBeCloseTo(3, 12);
    expect(U).toBeNull();
    expect(V).toBeNull();
  });

  it('symSqrtm', () => {
    for (const r of ref.sqrtm) expectClose(numbers(symSqrtm(r.A as Entries)), r.root);
    expect(
      symSqrtm([
        [4, 1],
        [0, 9],
      ])
    ).toEqual([
      ['2', '1/5'],
      ['0', '3'],
    ]);
    expect(() =>
      symSqrtm([
        [0, 1],
        [0, 0],
      ])
    ).toThrow(RangeError);
    expect(() => symSqrtm([[1, 2]])).toThrow(RangeError);
  });

  it('symNorm of a vector', () => {
    for (const [p, want] of ref.vector.norms) {
      const order = p === 'inf' ? Infinity : p === '-inf' ? -Infinity : Number(p);
      expect(pairOf(symNorm(ref.vector.v, order))[0]).toBeCloseTo(Number(want), 12);
    }
    expect(symNorm(['a', 'b'])).toBe('sqrt(a^2 + b^2)');
    expect(symNorm(['a', 'b'], 1)).toBe('abs(a) + abs(b)');
    expect(() =>
      symNorm(
        [
          [1, 2],
          [3, 4],
        ],
        3
      )
    ).toThrow(RangeError);
    expect(() => symNorm([1, 2], NaN)).toThrow();
  });

  it('rejects wrong types and ragged matrices', () => {
    expect(() => symRref(wrongType<string[][]>('a'))).toThrow(TypeError);
    expect(() => symPinv([[1, 2], [3]])).toThrow(RangeError);
    expect(() => symQr([[NaN, 1]])).toThrow();
    expect(symRref([])).toEqual([]);
    expect(symSqrtm([])).toEqual([]);
  });
});

describe('shapes, order and roots', () => {
  const A = [
    ['a', 'b', 'c'],
    ['d', 'e', 'f'],
  ];

  it('symTranspose, symTril, symTriu, symVertcat', () => {
    expect(symTranspose(A)).toEqual([
      ['a', 'd'],
      ['b', 'e'],
      ['c', 'f'],
    ]);
    expect(symTranspose(['a', 'b'])).toEqual([['a'], ['b']]);
    expect(symTril(A)).toEqual([
      ['a', '0', '0'],
      ['d', 'e', '0'],
    ]);
    expect(symTril(A, 1)).toEqual([
      ['a', 'b', '0'],
      ['d', 'e', 'f'],
    ]);
    expect(symTriu(A, 1)).toEqual([
      ['0', 'b', 'c'],
      ['0', '0', 'f'],
    ]);
    expect(symVertcat(A, ['x', 'y', 'z'], [])).toEqual([...A, ['x', 'y', 'z']]);
    expect(() => symVertcat(A, ['x'])).toThrow(RangeError);
    expect(() => symTril(A, 0.5)).toThrow(TypeError);
  });

  it('symReshape goes down the columns', () => {
    expect(symReshape(A, 3, 2)).toEqual([
      ['a', 'e'],
      ['d', 'c'],
      ['b', 'f'],
    ]);
    expect(symReshape(A, null, 1).flat()).toEqual(['a', 'd', 'b', 'e', 'c', 'f']);
    expect(() => symReshape(A, 4, 2)).toThrow(RangeError);
    expect(() => symReshape(A, null, 4)).toThrow(RangeError);
    expect(() => symReshape(A, NaN, 2)).toThrow(RangeError);
  });

  it('symSort sorts numbers by value and then expressions', () => {
    const { values, index } = symSort([7, 'c', '1/2', 'sqrt(2)', 'a', '-pi']);
    expect(values).toEqual(['-pi', '1/2', 'sqrt(2)', '7', 'a', 'c']);
    expect(index).toEqual([5, 2, 3, 0, 4, 1]);
    // MATLAB returns the sorted numbers and then the sorted expressions.
    expect(symSort(['b', 3, 'a', 9], { direction: 'descend' }).values).toEqual([
      '9',
      '3',
      'b',
      'a',
    ]);
    const M = [
      [3, 'sqrt(10)'],
      ['1/3', 0],
    ];
    expect(symSort(M).values).toEqual([
      ['1/3', '0'],
      ['3', 'sqrt(10)'],
    ]);
    expect(symSort(M, { dim: 2 }).index).toEqual([
      [0, 1],
      [1, 0],
    ]);
    expect(symSort([]).values).toEqual([]);
  });

  it('symNthroot is the real root', () => {
    expect(symNthroot(-8, 3)).toBe('-2');
    expect(symNthroot('54', 3)).toBe('3*2^(1/3)');
    expect(symNthroot('x^3', 3)).toBe('x');
    expect(symNthroot('4*x^2', 2)).toBe('2*abs(x)');
    expect(symNthroot('-32', -5)).toBe('-1/2');
    expect(symNthroot([['1/8', 27]], 3)).toEqual([['1/2', '3']]);
    expect(() => symNthroot(-4, 2)).toThrow(RangeError);
    expect(() => symNthroot(4, 0)).toThrow(RangeError);
  });
});
