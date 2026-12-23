/**
 * Symbolic arrays, symmetrized arrays, cones, padding, spans and lookups (#1704).
 *
 * These functions have Wolfram and Mathcad names, and no kernel of either was available.
 * `array-structures-ref.py` evaluates the definitions of `Symmetrize` and `TensorWedge` with SymPy
 * rationals; no Python runs at test time. The other expected values are the documented examples of
 * `PadLeft` and `PadRight` and values worked out by hand from the definition.
 */

import { readFileSync } from 'node:fs';
import { Complex } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  ArrayDot,
  ArrayExpand,
  ArraySimplify,
  ComponentExpand,
  DenseMatrix,
  Indexed,
  Matrices,
  MatrixSymbol,
  NonThreadable,
  PadLeft,
  PadRight,
  Span,
  SymbolicDeltaProductArray,
  SymbolicIdentityArray,
  SymbolicOnesArray,
  SymbolicZerosArray,
  SymmetrizedArray,
  Symmetrize,
  TargetStructure,
  TensorWedge,
  UnitVector,
  VectorGreater,
  VectorGreaterEqual,
  VectorLess,
  VectorLessEqual,
  VectorSymbol,
  Vectors,
  isNonThreadable,
  vec,
  vhlookup,
  type OrderingCone,
} from '../../../src/index.js';

type Nested = number | Nested[];
type Slots = 'Symmetric' | 'Antisymmetric';

const ref = JSON.parse(
  readFileSync(new URL('./array-structures-ref.json', import.meta.url), 'utf8')
) as {
  symmetrize: { T: Nested[]; kind: Slots; slots: number[]; y: Nested }[];
  wedge: { a: Nested[]; b: Nested[]; y: Nested }[];
};

function near(actual: unknown, expected: unknown): void {
  const a = [actual].flat(Infinity) as number[];
  const b = [expected].flat(Infinity) as number[];
  expect(a.length).toBe(b.length);
  a.forEach((x, i) => expect(Math.abs(x - b[i])).toBeLessThan(1e-13));
}

describe('symmetrized arrays (#1704)', () => {
  it('Symmetrize is the mean over the permutations', () => {
    for (const { T, kind, slots, y } of ref.symmetrize) {
      const r = Symmetrize(T, { kind, slots });
      near(r.toArray(), y);
      if (slots.length === r.dims.length) near(Symmetrize(T, kind).toArray(), y);
      // The independent entries give the array back.
      expect(SymmetrizedArray(r.rules, r.dims, r.symmetry).toArray()).toEqual(r.toArray());
    }
    const H = Symmetrize(
      [
        [1, new Complex(2, 4)],
        [0, 3],
      ],
      'Hermitian'
    ).toArray();
    expect(H).toEqual([
      [new Complex(1, 0), new Complex(1, 2)],
      [new Complex(1, -2), new Complex(3, 0)],
    ]);
    expect(
      Symmetrize(
        [
          [1, 2],
          [3, 4],
        ],
        'ZeroSymmetric'
      ).toArray()
    ).toEqual([
      [0, 0],
      [0, 0],
    ]);
    expect(() => Symmetrize([[1, 2, 3]])).toThrow(RangeError);
    expect(() =>
      Symmetrize(
        [
          [1, 2],
          [3, 4],
        ],
        { kind: 'Symmetric', slots: [0, 2] }
      )
    ).toThrow(RangeError);
  });

  it('SymmetrizedArray fills the entries that the symmetry derives', () => {
    const S = SymmetrizedArray([{ index: [0, 1, 2], value: 6 }], [3, 3, 3], 'Antisymmetric');
    expect(S.get([1, 0, 2])).toBe(-6);
    expect(S.get([1, 2, 0])).toBe(6);
    expect(S.get([0, 0, 2])).toBe(0);
    expect(S.rules).toEqual([{ index: [0, 1, 2], value: 6 }]);
    // A cyclic symmetry given by a permutation.
    const C = SymmetrizedArray([{ index: [0, 0, 1], value: 2 }], [2, 2, 2], {
      perm: [1, 2, 0],
      sign: 1,
    });
    expect([C.get([0, 1, 0]), C.get([1, 0, 0]), C.get([1, 1, 0])]).toEqual([2, 2, 0]);
    expect(() => SymmetrizedArray([{ index: [0, 0], value: 1 }], [2, 2], 'Antisymmetric')).toThrow(
      RangeError
    );
    expect(() =>
      SymmetrizedArray(
        [
          { index: [0, 1], value: 1 },
          { index: [1, 0], value: 2 },
        ],
        [2, 2]
      )
    ).toThrow(RangeError);
    expect(() => SymmetrizedArray([{ index: [2, 0], value: 1 }], [2, 2])).toThrow(RangeError);
    expect(() => S.get([0, 0, 3])).toThrow(RangeError);
  });

  it('TensorWedge is the sum over the shuffles', () => {
    for (const { a, b, y } of ref.wedge) near(TensorWedge(a, b).toArray(), y);
    // Three vectors give the determinant.
    const T = TensorWedge([1, 2, 3], [0, 1, 4], [5, 6, 0]);
    expect(T.get([0, 1, 2])).toBeCloseTo(1, 13);
    // The product is associative.
    near(TensorWedge(TensorWedge([1, 2, 3], [0, 1, 4]), [5, 6, 0]).toArray(), T.toArray());
    expect(() => TensorWedge()).toThrow(RangeError);
    expect(() => TensorWedge([1, 2], [1, 2, 3])).toThrow(RangeError);
  });
});

describe('symbolic arrays (#1704)', () => {
  it('Vectors and Matrices test membership', () => {
    expect(Vectors(2).contains([1, 2.5])).toBe(true);
    expect(Vectors(2).contains([1, 2, 3])).toBe(false);
    expect(Vectors(2, 'Integers').contains([1, 2.5])).toBe(false);
    expect(Vectors(1, 'Reals').contains([new Complex(0, 1)])).toBe(false);
    expect(Vectors(1, 'Complexes').contains([new Complex(0, 1)])).toBe(true);
    expect(Matrices([1, 2]).contains([[1, 2]])).toBe(true);
    expect(
      Matrices(2, 'Reals', 'Symmetric').contains([
        [1, 2],
        [3, 1],
      ])
    ).toBe(false);
    const hermitian = [
      [1, new Complex(0, 2)],
      [new Complex(0, -2), 1],
    ];
    expect(Matrices(2, 'Complexes', 'Hermitian').contains(hermitian)).toBe(true);
    expect(Matrices(2, 'Complexes', 'Symmetric').contains(hermitian)).toBe(false);
    expect(() => Vectors(-1)).toThrow(RangeError);
    expect(() => Reflect.apply(Matrices, undefined, [[1, 2, 3]])).toThrow(TypeError);
  });

  it('VectorSymbol and MatrixSymbol are nodes of the array algebra', () => {
    expect(ComponentExpand(VectorSymbol('x', 2))).toEqual(['x[0]', 'x[1]']);
    const M = MatrixSymbol('S', 2, 'Reals', 'Symmetric');
    expect(ArraySimplify({ kind: 'ArrayTranspose', expr: M })).toEqual(M);
    expect(() => MatrixSymbol('', 2)).toThrow(TypeError);
  });

  it('the constant arrays expand to their entries and simplify in products', () => {
    expect(ComponentExpand(SymbolicZerosArray([2, 1]))).toEqual([[0], [0]]);
    expect(ComponentExpand(SymbolicOnesArray([1, 3]))).toEqual([[1, 1, 1]]);
    const I = SymbolicIdentityArray([2, 3]);
    expect(I.dims).toEqual([2, 3, 2, 3]);
    const full = ComponentExpand(I) as number[][][][];
    for (let i = 0; i < 2; i++)
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 2; k++)
          for (let l = 0; l < 3; l++) expect(full[i][j][k][l]).toBe(i === k && j === l ? 1 : 0);
    const delta = SymbolicDeltaProductArray([2, 2, 3, 2], [[3, 0, 1]]);
    expect(Indexed(delta, [1, 1, 2, 1])).toBe(1);
    expect(Indexed(delta, [1, 1, 2, 0])).toBe(0);
    const A = MatrixSymbol('A', [2, 3]);
    const product = { kind: 'ArrayDot', left: SymbolicIdentityArray([2]), right: A } as const;
    expect(ArraySimplify(ArrayExpand(product))).toEqual(A);
    expect(() => SymbolicDeltaProductArray([2, 3], [[0, 1]])).toThrow(RangeError);
    expect(() => SymbolicDeltaProductArray([2, 2], [[0], [0, 1]])).toThrow(RangeError);
    expect(() => SymbolicOnesArray([1.5])).toThrow(RangeError);
  });

  it('Indexed gives an entry, a part, or a symbolic component', () => {
    expect(
      Indexed(
        [
          [1, 2],
          [3, 4],
        ],
        [1, 0]
      )
    ).toBe(3);
    expect(
      Indexed(
        [
          [1, 2],
          [3, 4],
        ],
        1
      )
    ).toEqual([3, 4]);
    expect(Indexed(new DenseMatrix(1, 2, [5, 6]), [0, 1])).toBe(6);
    expect(String(Indexed(VectorSymbol('x', 3), 'i'))).toBe('x[i]');
    expect(String(Indexed(MatrixSymbol('A', 3), [0, 'j']))).toBe('A[0,j]');
    expect(Indexed(MatrixSymbol('A', 3, 'Reals', 'Antisymmetric'), [1, 1])).toBe(0);
    expect(Indexed(SymbolicZerosArray([4]), 'i')).toBe(0);
    expect(() => Indexed(VectorSymbol('x', 3), 3)).toThrow(RangeError);
    expect(() => Indexed([1, 2], [0, 0])).toThrow(RangeError);
    expect(() => Indexed([1, 2], 'i')).toThrow(TypeError);
  });
});

describe('vector inequalities (#1704)', () => {
  it('compare by components by default', () => {
    expect(
      VectorGreater([
        [2, 3],
        [1, 1],
      ])
    ).toBe(true);
    expect(
      VectorGreater([
        [2, 1],
        [1, 1],
      ])
    ).toBe(false);
    expect(
      VectorGreaterEqual([
        [2, 1],
        [1, 1],
      ])
    ).toBe(true);
    expect(
      VectorLess([
        [0, 0],
        [1, 1],
        [2, 2],
      ])
    ).toBe(true);
    expect(
      VectorLess([
        [0, 0],
        [1, 1],
        [1, 2],
      ])
    ).toBe(false);
    expect(
      VectorLessEqual([
        [0, 0],
        [1, 1],
        [1, 2],
      ])
    ).toBe(true);
    expect(VectorGreaterEqual([[1, 2], 0])).toBe(true);
    // The order is partial.
    expect(
      VectorGreaterEqual([
        [1, 0],
        [0, 1],
      ]) ||
        VectorLessEqual([
          [1, 0],
          [0, 1],
        ])
    ).toBe(false);
    expect(VectorGreaterEqual([[NaN], [0]])).toBe(false);
    expect(VectorLessEqual([[Infinity], [Infinity]])).toBe(true);
    expect(() => VectorLess([[1]])).toThrow(RangeError);
    expect(() => VectorLess([[1], [1, 2]])).toThrow(RangeError);
  });

  it.each<[string, OrderingCone, number[], number[], number[]]>([
    ['norm', 'NormCone', [3, 4, 6], [3, 4, 5], [3, 4, 4.9]],
    ['exponential', 'ExponentialCone', [0, 2, 3], [0, 2, 2], [0, 2, 1.9]],
    ['dual exponential', 'DualExponentialCone', [-1, -1, 2], [-1, -1, 1], [-1, -1, 0.9]],
    ['power', { cone: 'PowerCone', alpha: 0.5 }, [4, 1, 1], [4, 1, -2], [4, 1, 2.1]],
    ['dual power', { cone: 'DualPowerCone', alpha: 0.5 }, [2, 2, 1], [2, 2, 4], [2, 2, 4.1]],
  ])('the %s cone separates interior, boundary and outside', (_, cone, interior, edge, outside) => {
    const zero = interior.map(() => 0);
    expect(VectorGreater([interior, zero], cone)).toBe(true);
    expect(VectorGreater([edge, zero], cone)).toBe(false);
    expect(VectorGreaterEqual([edge, zero], cone)).toBe(true);
    expect(VectorLessEqual([zero, edge], cone)).toBe(true);
    expect(VectorLess([zero, interior], cone)).toBe(true);
    expect(VectorGreaterEqual([outside, zero], cone)).toBe(false);
  });

  it('a cone and its dual have nonnegative inner products', () => {
    // The definition of the dual cone, sampled on the boundary of both.
    for (const x of [-2, -0.5, 0.3, 1.7]) {
      const p = [x, 1.2, 1.2 * Math.exp(x / 1.2) * (1 + 1e-12)];
      expect(VectorGreaterEqual([p, [0, 0, 0]], 'ExponentialCone')).toBe(true);
      for (const u of [-3, -1, -0.2]) {
        for (const v of [-1, 0.4, 2]) {
          const q = [u, v, -u * Math.exp(v / u - 1) * (1 + 1e-12)];
          expect(VectorGreaterEqual([q, [0, 0, 0]], 'DualExponentialCone')).toBe(true);
          expect(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]).toBeGreaterThan(-1e-12);
        }
      }
    }
  });

  it('the semidefinite cone orders symmetric matrices', () => {
    const zero = [
      [0, 0],
      [0, 0],
    ];
    expect(
      VectorGreater(
        [
          [
            [2, 1],
            [1, 2],
          ],
          zero,
        ],
        'SemidefiniteCone'
      )
    ).toBe(true);
    expect(
      VectorGreater(
        [
          [
            [1, 1],
            [1, 1],
          ],
          zero,
        ],
        'SemidefiniteCone'
      )
    ).toBe(false);
    expect(
      VectorGreaterEqual(
        [
          [
            [1, 1],
            [1, 1],
          ],
          zero,
        ],
        'SemidefiniteCone'
      )
    ).toBe(true);
    expect(
      VectorGreaterEqual(
        [
          [
            [1, 2],
            [2, 1],
          ],
          zero,
        ],
        'SemidefiniteCone'
      )
    ).toBe(false);
    expect(() => VectorLess([[1], [2]], 'SemidefiniteCone')).toThrow(RangeError);
    expect(() => VectorLess([[1], [2]], 'Cube' as 'NormCone')).toThrow(RangeError);
    expect(() => VectorLess([[1, 1, 1], 0], { cone: 'PowerCone', alpha: 2 })).toThrow(RangeError);
  });
});

describe('padding (#1704)', () => {
  const abc = ['a', 'b', 'c'];
  const xyz = ['x', 'y', 'z'];

  it('PadLeft and PadRight reproduce the documented examples', () => {
    expect(PadLeft(abc, 10).join('')).toBe('0000000abc');
    expect(PadRight(abc, 10).join('')).toBe('abc0000000');
    expect(PadLeft(abc, 10, 'x').join('')).toBe('xxxxxxxabc');
    expect(PadLeft(abc, 10, xyz).join('')).toBe('zxyzxyzabc');
    expect(PadRight(abc, 10, xyz).join('')).toBe('abcxyzxyzx');
  });

  it('cut, take a margin and fill ragged arrays', () => {
    expect(PadLeft([1, 2, 3, 4], 2)).toEqual([3, 4]);
    expect(PadRight([1, 2, 3, 4], 2)).toEqual([1, 2]);
    expect(PadLeft([1, 2], 5, 0, 1)).toEqual([0, 0, 1, 2, 0]);
    expect(PadRight([1, 2], 5, 0, 1)).toEqual([0, 1, 2, 0, 0]);
    expect(PadLeft([1, 2], -4)).toEqual(PadRight([1, 2], 4));
    expect(PadRight([[1], [2, 3], []])).toEqual([
      [1, 0],
      [2, 3],
      [0, 0],
    ]);
    expect(PadLeft([[1]], [2, 3], 7)).toEqual([
      [7, 7, 7],
      [7, 7, 1],
    ]);
    expect(PadLeft([], 2)).toEqual([0, 0]);
    expect(() => PadLeft([1], 1.5)).toThrow(RangeError);
    expect(() => PadLeft([1], 3, [])).toThrow(RangeError);
    expect(() => Reflect.apply(PadRight, undefined, ['ab', 3])).toThrow(TypeError);
  });
});

describe('structures, spans and lookups (#1704)', () => {
  it('UnitVector and TargetStructure', () => {
    expect(UnitVector(1)).toEqual([0, 1]);
    expect(UnitVector(4, 2)).toEqual([0, 0, 1, 0]);
    expect(UnitVector(3, 1, { targetStructure: 'Structured' })).toMatchObject({
      structure: 'UnitVector',
      parameters: [1],
    });
    expect(UnitVector(3, 1, { targetStructure: 'Dense' })).toEqual([0, 1, 0]);
    expect(UnitVector(3, 1, { targetStructure: 'Sparse' })).toMatchObject({
      rules: [{ index: [1], value: 1 }],
    });
    expect(() => UnitVector(2, 2)).toThrow(RangeError);
    const cases: [string, number[][], number[]][] = [
      [
        'Diagonal',
        [
          [2, 0],
          [0, 3],
        ],
        [2, 3],
      ],
      [
        'Toeplitz',
        [
          [1, 2, 3],
          [4, 1, 2],
        ],
        [1, 4, 2, 3],
      ],
      [
        'Hankel',
        [
          [1, 2, 3],
          [2, 3, 4],
        ],
        [1, 2, 3, 4],
      ],
      [
        'Symmetric',
        [
          [1, 2, 3],
          [2, 4, 5],
          [3, 5, 7],
        ],
        [1, 2, 4, 3, 5, 7],
      ],
    ];
    for (const [structure, A, parameters] of cases) {
      const s = TargetStructure(A, 'Structured');
      expect([s.structure, s.parameters]).toEqual([structure, parameters]);
      expect(s.toArray()).toEqual(A);
      expect(TargetStructure(A, 'Dense')).toEqual(A);
    }
    expect(() =>
      TargetStructure(
        [
          [1, 2],
          [3, 4],
        ],
        'Structured'
      )
    ).toThrow(RangeError);
    expect(() => TargetStructure([[1]], 'Other' as 'Dense')).toThrow(RangeError);
  });

  it('Span selects both ends', () => {
    const list = ['a', 'b', 'c', 'd', 'e'];
    expect(Span(1, 3).take(list).join('')).toBe('bcd');
    expect(Span(1, -2).take(list).join('')).toBe('bcd');
    expect(Span(0, 'All', 2).take(list).join('')).toBe('ace');
    expect(Span(-1, 0, -2).take(list).join('')).toBe('eca');
    expect(Span('All', 'All', -1).take([1, 2, 3])).toEqual([3, 2, 1]);
    expect(Span().indices(2)).toEqual([0, 1]);
    expect(() => Span(0, 9).take(list)).toThrow(RangeError);
    expect(() => Span(0, 1, 0)).toThrow(RangeError);
  });

  it('vec makes a range or stacks columns', () => {
    expect(vec(1, 4)).toEqual([1, 2, 3, 4]);
    expect(vec(3, 1)).toEqual([3, 2, 1]);
    expect(vec(1, 0.5, 3)).toEqual([1, 1.5, 2, 2.5, 3]);
    expect(vec(0, 0.1, 0.3)).toHaveLength(4);
    expect(
      vec([
        [1, 2],
        [3, 4],
      ])
    ).toEqual([1, 3, 2, 4]);
    // vec(A X B) = (Bᵀ ⊗ A) vec(X)
    const A = [
      [1, 2],
      [3, 5],
    ];
    const X = [
      [2, -1],
      [0, 4],
    ];
    const B = [
      [1, 3],
      [2, 7],
    ];
    const left = vec(ArrayDot(ArrayDot(A, X) as number[][], B) as number[][]);
    const x = vec(X);
    const right = [0, 1, 2, 3].map((r) =>
      x.reduce((s, v, c) => s + B[Math.floor(c / 2)][Math.floor(r / 2)] * A[r % 2][c % 2] * v, 0)
    );
    expect(left).toEqual(right);
    expect(() => vec(0, -1, 3)).toThrow(RangeError);
    expect(() => vec(0, 0, 3)).toThrow(RangeError);
    expect(() => vec(NaN, 3)).toThrow(RangeError);
  });

  it('vhlookup finds the entry at a row label and a column label', () => {
    const table = [
      ['', 10, 20, 30],
      ['a', 1, 2, 3],
      ['b', 4, 5, 6],
      ['b', 7, 8, 9],
    ];
    expect(vhlookup('a', 20, table)).toBe(2);
    expect(vhlookup('b', 30, table)).toEqual([[6], [9]]);
    const numbers = [
      [0, 10, 20, 30],
      [1, 1, 2, 3],
      [2, 4, 5, 6],
    ];
    expect(vhlookup(1.9, 21, numbers, { modifier: 'near' })).toBe(5);
    expect(vhlookup([1, 1], [15, 35], numbers, { modifier: 'range' })).toEqual([[2, 3]]);
    expect(vhlookup(1, 20, numbers, { modifier: 'gt' })).toBe(6);
    expect(vhlookup(2, 10, numbers, { modifier: (x, z) => x === z })).toBe(4);
    expect(() => vhlookup('c', 10, table)).toThrow(RangeError);
    expect(() => vhlookup(1, 10, [[1, 2], [3]])).toThrow(RangeError);
  });

  it('NonThreadable marks a value', () => {
    expect(isNonThreadable(NonThreadable([1, 2]))).toBe(true);
    expect(NonThreadable([1, 2]).value).toEqual([1, 2]);
    expect(isNonThreadable([1, 2])).toBe(false);
    expect(isNonThreadable(null)).toBe(false);
  });
});
