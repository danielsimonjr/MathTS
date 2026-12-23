/**
 * Public surface of the second part of the linear algebra parity work (#1704) on
 * `@danielsimonjr/mathts-functions`: the re-exports, the global maximum functions, and the list
 * functions that know `NonThreadable` and `SameTest`.
 *
 * The matrix package tests each algorithm against SciPy, NumPy and SymPy. Here the expected maxima
 * come from calculus, as the comment at each one says.
 */

import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import { NumericError } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import * as functionsPkg from '../../src/index.js';
import {
  NArgMax,
  NMaxValue,
  NonThreadable,
  elementwise,
  hermiteNormalForm,
  gather,
  split,
  mapThread,
  matrixTranspose,
  matvec,
  qz,
  smithNormalForm,
  thread,
} from '../../src/index.js';

const REEXPORTED = [
  'HermiteReduce',
  'HermiteDecomposition',
  'SmithReduce',
  'SmithDecomposition',
  'PfaffianDet',
  'LDLDecomposition',
  'PolynomialHermiteDecomposition',
  'PolynomialHermiteReduce',
  'PolynomialSmithDecomposition',
  'PolynomialSmithReduce',
  'PopovDecomposition',
  'RankDecomposition',
  'RangeSpace',
  'DrazinInverse',
  'FrobeniusReduce',
  'FrobeniusDecomposition',
  'JordanReduce',
  'EigenvalueDecomposition',
  'OrderedSchurDecomposition',
  'eighTridiagonal',
  'eigvalshTridiagonal',
  'eigBanded',
  'eigvalsBanded',
  'pinvh',
  'solveCirculant',
  'matmulToeplitz',
  'solvehBanded',
  'cossin',
  'diagsvd',
  'orthogonalProcrustes',
  'qrMultiply',
  'matrixBalance',
  'coshm',
  'sinhm',
  'tanhm',
  'tanm',
  'expmFrechet',
  'expmCond',
  'vecmat',
  'vecdot',
  'multiDot',
  'tensorinv',
  'tensorsolve',
  'pagepinv',
  'pagelsqminnorm',
  'PadLeft',
  'PadRight',
  'Span',
  'NonThreadable',
  'isNonThreadable',
  'vec',
  'vhlookup',
  'Vectors',
  'Matrices',
  'VectorSymbol',
  'MatrixSymbol',
  'SymbolicZerosArray',
  'SymbolicOnesArray',
  'SymbolicIdentityArray',
  'SymbolicDeltaProductArray',
  'Indexed',
  'SymmetrizedArray',
  'Symmetrize',
  'TensorWedge',
  'TargetStructure',
  'UnitVector',
  'VectorGreater',
  'VectorGreaterEqual',
  'VectorLess',
  'VectorLessEqual',
  'LinAlgError',
  'diagonal',
] as const;

describe('re-exports (#1704)', () => {
  it('exposes the matrix implementations', () => {
    for (const name of REEXPORTED) {
      expect(functionsPkg[name], name).toBeTypeOf('function');
      expect(functionsPkg[name], name).toBe(matrixPkg[name]);
    }
  });

  it('matvec and matrixTranspose accept stacks', () => {
    expect(matvec([[[1, 2]], [[3, 4]]], [1, 1])).toEqual([[3], [7]]);
    expect(matvec(Float64Array.from([1, 2]), 1, 2, Float64Array.from([3, 4]))).toEqual(
      Float64Array.from([11])
    );
    expect(matrixTranspose([[[1, 2]], [[3, 4]]])).toEqual([
      [[1], [2]],
      [[3], [4]],
    ]);
  });

  it('diagonal keeps the matrix class, and an expression equals the direct call', () => {
    const { diagonal, evaluate, matrix, sparse } = functionsPkg;
    const rows = [
      [1, 2, 3],
      [4, 5, 6],
    ];
    const call = (a: unknown, ...rest: number[]) =>
      diagonal(a, ...rest) as { size(): number[]; storage(): string; toArray(): unknown };
    expect(call(matrix(rows)).storage()).toBe('dense');
    expect(call(matrix(rows)).toArray()).toEqual([1, 5]);
    expect(call(sparse(rows), 1).storage()).toBe('sparse');
    expect(call(sparse(rows), 1).toArray()).toEqual([[2], [6]]);
    expect(call(sparse(rows), 1, 1, 0).toArray()).toEqual([[4]]);
    // numpy.diagonal(numpy.arange(12).reshape(2, 2, 3), 1, -2, -1)
    const stack = [
      [
        [0, 1, 2],
        [3, 4, 5],
      ],
      [
        [6, 7, 8],
        [9, 10, 11],
      ],
    ];
    expect(call(matrix(stack), 1).storage()).toBe('dense');
    expect(call(matrix(stack), 1).toArray()).toEqual([
      [1, 5],
      [7, 11],
    ]);
    for (const A of [rows, matrix(rows), sparse(rows)]) {
      expect(evaluate('diagonal(A)', { A })).toEqual(diagonal(A));
      expect(evaluate('diagonal(A, -1)', { A })).toEqual(diagonal(A, -1));
      expect(evaluate('diagonal(A, 1, 1, 0)', { A })).toEqual(diagonal(A, 1, 1, 0));
    }
  });

  it('matrixTranspose equals the matrix implementation', () => {
    const stack = Array.from({ length: 2 }, (_, i) =>
      Array.from({ length: 3 }, (_, j) => Array.from({ length: 4 }, (_, k) => i * 100 + j * 10 + k))
    );
    expect(matrixTranspose(stack)).toEqual(matrixPkg.matrixTranspose(stack));
    expect(matrixTranspose(stack[1])).toEqual(matrixPkg.matrixTranspose(stack[1]));
  });

  it('the older names share one implementation', () => {
    const A = [
      [2, 4, 4],
      [-6, 6, 12],
      [10, -4, -16],
    ];
    expect(hermiteNormalForm(A)).toEqual(functionsPkg.HermiteReduce(A));
    expect(smithNormalForm(A).D).toEqual(functionsPkg.SmithReduce(A));
    // gcd of the entries is 2, gcd of the 2 x 2 minors is 12, and |det| is 144.
    expect(smithNormalForm(A).invariants).toEqual([2n, 6n, 12n]);
    const { AA, BB, Q, Z } = qz(
      [
        [1, 2],
        [3, 4],
      ],
      [
        [2, 0],
        [1, 3],
      ]
    );
    const product = (T: number[][]): number[] =>
      [0, 1].flatMap((i) =>
        [0, 1].map((j) => {
          let s = 0;
          for (let k = 0; k < 2; k++) for (let l = 0; l < 2; l++) s += Q[i][k] * T[k][l] * Z[j][l];
          return Math.round(s * 1e12) / 1e12;
        })
      );
    expect(product(AA)).toEqual([1, 2, 3, 4]);
    expect(product(BB)).toEqual([2, 0, 1, 3]);
  });
});

describe('NMaxValue and NArgMax (#1704)', () => {
  it('find a smooth maximum inside the box', () => {
    // d/dx (x exp(-x)) = 0 at x = 1.
    expect(NMaxValue(([x]) => x * Math.exp(-x), [[0, 5]])).toBeCloseTo(1 / Math.E, 12);
    expect(NArgMax(([x]) => x * Math.exp(-x), [[0, 5]])[0]).toBeCloseTo(1, 6);
  });

  it('find the highest of many local maxima', () => {
    // -Rastrigin has its only global maximum, 0, at the origin.
    const f = (x: number[]): number =>
      -x.reduce((s, v) => s + v * v - 10 * Math.cos(2 * Math.PI * v) + 10, 0);
    const box: [number, number][] = [
      [-4.5, 5.12],
      [-5.12, 4],
    ];
    expect(NMaxValue(f, box)).toBeCloseTo(0, 10);
    NArgMax(f, box).forEach((x) => expect(Math.abs(x)).toBeLessThan(1e-6));
  });

  it('reach a maximum on the edge of the box', () => {
    expect(
      NArgMax(
        ([x, y]) => x - y,
        [
          [0, 2],
          [1, 3],
        ]
      )
    ).toEqual([2, 1]);
  });

  it('respect constraints', () => {
    // Lagrange: max x + y on x^2 + y^2 <= 2 is 2 at (1, 1); max x y on x + y = 4 is 4 at (2, 2).
    const disk = { ineq: [([x, y]: number[]) => x * x + y * y - 2] };
    expect(
      NMaxValue(
        ([x, y]) => x + y,
        [
          [0, 2],
          [0, 2],
        ],
        disk
      )
    ).toBeCloseTo(2, 7);
    const line = { eq: [([x, y]: number[]) => x + y - 4] };
    const at = NArgMax(
      ([x, y]) => x * y,
      [
        [0, 5],
        [0, 5],
      ],
      line
    );
    expect(at[0]).toBeCloseTo(2, 5);
    expect(at[1]).toBeCloseTo(2, 5);
    expect(() => NMaxValue(([x]) => x, [[0, 1]], { ineq: [() => 1] })).toThrow(NumericError);
  });

  it('refuse a bad objective, box or option', () => {
    expect(() => NMaxValue(([x]) => x, [[0, Infinity]])).toThrow(RangeError);
    expect(() => NMaxValue(([x]) => x, [[1, 0]])).toThrow(RangeError);
    expect(() => Reflect.apply(NMaxValue, undefined, ['x', [[0, 1]]])).toThrow(TypeError);
    expect(() => Reflect.apply(NMaxValue, undefined, [() => 'x', [[0, 1]]])).toThrow(TypeError);
    expect(() => NArgMax(([x]) => x, [[0, 1]], { sed: 1 } as object)).toThrow();
  });
});

describe('NonThreadable and SameTest (#1704)', () => {
  it('list functions pass a NonThreadable value whole', () => {
    const dot = (x: unknown, v: unknown): number =>
      (x as number) * (v as number[]).reduce((s, y) => s + y, 0);
    const v = NonThreadable([7, 8, 9]);
    expect(thread(dot, [[1, 2], v])).toEqual([24, 48]);
    expect(mapThread(dot, [[1, 2], v])).toEqual([24, 48]);
    expect(elementwise(dot, [1, 2], v)).toEqual([24, 48]);
    // Without the mark the lengths do not agree.
    expect(() =>
      thread(dot, [
        [1, 2],
        [7, 8, 9],
      ])
    ).toThrow();
  });

  it('SameTest is the second argument of split and gather', () => {
    const near = (a: number, b: number): boolean => Math.abs(a - b) < 0.5;
    expect(split([1, 1.2, 3, 3.1, 1.1], near)).toEqual([[1, 1.2], [3, 3.1], [1.1]]);
    expect(gather([1, 1.2, 3, 3.1, 1.1], near)).toEqual([
      [1, 1.2, 1.1],
      [3, 3.1],
    ]);
  });
});
