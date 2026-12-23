/**
 * Products and solvers over stacks of matrices (#1704).
 *
 * `stacked-products-ref.py` writes the expected values with NumPy 2.5.5 to
 * `stacked-products-ref.json`; no Python runs at test time. The oracle of `pagepinv` and
 * `pagelsqminnorm` is NumPy `pinv` over the same stack.
 */

import { readFileSync } from 'node:fs';
import { Complex, NumericError } from '@danielsimonjr/mathts-core';
import { describe, expect, it } from 'vitest';
import {
  DenseMatrix,
  LinAlgError,
  SparseMatrix,
  diagonal,
  invBatched,
  matrixTranspose,
  matvec,
  multiDot,
  pagelsqminnorm,
  pagepinv,
  solveBatched,
  tensorinv,
  tensorsolve,
  vecdot,
  vecmat,
} from '../../../src/index.js';

type Nested = number | Nested[];
type Encoded = Nested | { re: Nested; im: Nested };
interface Pair {
  a: Encoded;
  b: Encoded;
  y: Encoded;
}

const ref = JSON.parse(
  readFileSync(new URL('./stacked-products-ref.json', import.meta.url), 'utf8')
) as {
  meta: { numpy: string };
  matvec: Pair[];
  vecmat: Pair[];
  vecdot: (Pair & { axis: number })[];
  multiDot: { arrays: Encoded[]; y: Encoded }[];
  tensorinv: { a: Encoded; ind: number; y: Encoded }[];
  tensorsolve: (Pair & { axes: number[] | null })[];
  diagonal: { a: Encoded; offset: number; axis1: number; axis2: number; y: Encoded }[];
  transpose: { a: Encoded; y: Encoded }[];
  pinv: Record<'a' | 'b' | 'pinv' | 'x' | 'first' | 'pinvFirst', Nested[]>[];
  broadcast: Record<'a' | 'b' | 'x', Nested[]>;
};

/** The fixture as a nested array, with `Complex` entries for a complex fixture. */
function dec(x: Encoded): Nested[] {
  const zip = (re: Nested, im: Nested): unknown =>
    Array.isArray(re)
      ? re.map((v, i) => zip(v, (im as Nested[])[i]))
      : new Complex(re, im as number);
  return (typeof x === 'object' && 're' in x ? zip(x.re, x.im) : x) as Nested[];
}

function shape(x: unknown): number[] {
  return Array.isArray(x) ? [x.length, ...shape(x[0])] : [];
}

function flat(x: unknown): [number, number][] {
  if (Array.isArray(x)) return x.flatMap(flat);
  return x instanceof Complex ? [[x.re, x.im]] : [[x as number, 0]];
}

function near(actual: unknown, expected: unknown, tol = 1e-12): void {
  expect(shape(actual)).toEqual(shape(expected));
  const a = flat(actual);
  const b = flat(expected);
  const size = Math.max(1, ...b.map(([re, im]) => Math.hypot(re, im)));
  const error = Math.max(0, ...a.map(([re, im], i) => Math.hypot(re - b[i][0], im - b[i][1])));
  expect(error / size).toBeLessThan(tol);
}

describe('products over stacks (#1704)', () => {
  it('matvec, vecmat and vecdot match NumPy, with broadcasting and complex vectors', () => {
    expect(ref.meta.numpy).toBe('2.5.5');
    for (const { a, b, y } of ref.matvec) near(matvec(dec(a), dec(b)), dec(y));
    for (const { a, b, y } of ref.vecmat) near(vecmat(dec(a), dec(b)), dec(y));
    for (const { a, b, axis, y } of ref.vecdot) near(vecdot(dec(a), dec(b), axis), dec(y));
  });

  it('matvec keeps the flat form', () => {
    const A = Float64Array.from([1, 2, 3, 4]);
    expect(matvec(A, 2, 2, Float64Array.from([1, 1]))).toEqual(Float64Array.from([3, 7]));
    expect(() => matvec(A, 2, 3, Float64Array.from([1, 1, 1]))).toThrow(/length 4/);
    expect(matvec(new DenseMatrix(2, 2, [1, 2, 3, 4]), Float64Array.from([1, 1]))).toEqual([3, 7]);
  });

  it('multiDot matches multi_dot', () => {
    for (const { arrays, y } of ref.multiDot) near(multiDot(arrays.map(dec)), dec(y));
    expect(() => multiDot([[[1]]])).toThrow(RangeError);
    expect(() => multiDot([[[1, 2]], [[1, 2]]])).toThrow(RangeError);
    expect(() => multiDot([[[1]], [1], [[1]]])).toThrow(RangeError);
  });

  it('refuses shapes that do not fit and entries that are not numbers', () => {
    expect(() => matvec([[1, 2]], [1, 2, 3])).toThrow(RangeError);
    expect(() => matvec([1, 2], [1, 2])).toThrow(RangeError);
    expect(() => vecmat([1], [[1], [2]])).toThrow(RangeError);
    expect(() => vecdot([1, 2], [1, 2, 3])).toThrow(RangeError);
    expect(() => vecdot([1, 2], [1, 2], 1)).toThrow(RangeError);
    expect(() => Reflect.apply(vecdot, undefined, [['1'], [1]])).toThrow(TypeError);
    expect(vecdot([], [])).toBe(0);
    expect(vecdot([NaN], [1])).toBeNaN();
    expect(vecdot([Infinity], [2])).toBe(Infinity);
  });
});

describe('tensor equations (#1704)', () => {
  it('tensorinv matches tensorinv', () => {
    for (const { a, ind, y } of ref.tensorinv) near(tensorinv(dec(a), ind), dec(y), 1e-11);
    expect(() => tensorinv([[1, 2]], 1)).toThrow(RangeError);
    expect(() => tensorinv([[1]], 0)).toThrow(RangeError);
    // A NaN entry is not a singular matrix.
    expect(tensorinv([[NaN]], 1)).toEqual([[NaN]]);
    expect(() => tensorinv([[0]], 1)).toThrow(/singular/);
    expect(() =>
      tensorinv(
        [
          [1, 1],
          [1, 1],
        ],
        1
      )
    ).toThrow(NumericError);
  });

  it('tensorsolve matches tensorsolve, with and without axes', () => {
    for (const { a, b, axes, y } of ref.tensorsolve) {
      near(tensorsolve(dec(a), dec(b), axes ?? undefined), dec(y), 1e-11);
    }
    expect(() =>
      tensorsolve(
        [
          [1, 2],
          [3, 4],
        ],
        [1, 2, 3]
      )
    ).toThrow(RangeError);
    expect(() =>
      tensorsolve(
        [
          [1, 2],
          [2, 4],
        ],
        [1, 2]
      )
    ).toThrow(NumericError);
  });
});

describe('matrix structure over stacks (#1704)', () => {
  it('diagonal takes an offset, axes and stacks like numpy.diagonal', () => {
    for (const { a, offset, axis1, axis2, y } of ref.diagonal) {
      expect(diagonal(dec(a), offset, axis1, axis2)).toEqual(y);
      if (axis1 === -2) expect(diagonal(dec(a), offset)).toEqual(y);
    }
    const M = new DenseMatrix(2, 3, [1, 2, 3, 4, 5, 6]);
    expect((diagonal(M, 1) as DenseMatrix).toArray()).toEqual(M.diagonal(1).toArray());
    // A matrix gives a matrix of its class; numpy.diagonal(M, k, 1, 0) is the diagonal -k of M.
    for (const [k, y] of [
      [0, [[1], [5]]],
      [1, [[4]]],
      [-1, [[2], [6]]],
    ] as const) {
      const dense = diagonal(M, k, 1, 0) as DenseMatrix;
      expect(dense).toBeInstanceOf(DenseMatrix);
      expect(dense.toArray()).toEqual(y);
      const sparse = diagonal(SparseMatrix.fromDense(M), k, 1, 0) as SparseMatrix;
      expect(sparse).toBeInstanceOf(SparseMatrix);
      expect(sparse.toDense().toArray()).toEqual(y);
    }
    expect(() => diagonal(M, 0, 0, 0)).toThrow(RangeError);
    expect(() => diagonal(M, 0, 0, 2)).toThrow(RangeError);
    expect(() => diagonal(SparseMatrix.fromDense(M), 0.5)).toThrow(RangeError);
    expect(() => diagonal([1, 2, 3])).toThrow(RangeError);
    expect(() => diagonal([[1]], 0, 1, 1)).toThrow(RangeError);
    expect(() => diagonal([[1]], 0.5)).toThrow(RangeError);
  });

  it('matrixTranspose matches matrix_transpose, for elements of any type', () => {
    for (const { a, y } of ref.transpose) near(matrixTranspose(dec(a)), dec(y), 1e-300);
    expect(matrixTranspose([['a', 'b']])).toEqual([['a'], ['b']]);
    expect(matrixTranspose(new DenseMatrix(1, 2, [1, 2]))).toEqual([[1], [2]]);
    expect(() => matrixTranspose([1, 2])).toThrow(RangeError);
    expect(() => matrixTranspose([[1, 2], [3]])).toThrow(RangeError);
  });

  it('pagepinv and pagelsqminnorm match a stacked pinv, for both page orders', () => {
    for (const { a, b, pinv, x, first, pinvFirst } of ref.pinv) {
      near(pagepinv(a), pinv, 1e-11);
      near(pagelsqminnorm(a, b), x, 1e-11);
      near(pagepinv(first, { pageOrder: 'first' }), pinvFirst, 1e-11);
    }
    const { a, b, x } = ref.broadcast;
    near(pagelsqminnorm(a, b), x, 1e-11);
    expect(
      pagepinv(
        [
          [2, 0],
          [0, 1e-3],
        ],
        { tolerance: 0.01 }
      )
    ).toEqual([
      [0.5, 0],
      [0, 0],
    ]);
    expect(() => pagepinv([1, 2])).toThrow(RangeError);
    expect(() => pagepinv([[NaN]])).toThrow(RangeError);
    expect(() => pagelsqminnorm([[1]], [[1], [2]])).toThrow(RangeError);
    expect(() => pagepinv([[1]], { pageOrder: 'x' as 'last' })).toThrow(TypeError);
  });

  it('LinAlgError is the class that the solvers throw for a singular matrix', () => {
    expect(LinAlgError).toBe(NumericError);
    const S = [
      [1, 2],
      [2, 4],
    ];
    for (const f of [() => invBatched(S), () => solveBatched(S, [1, 2])]) {
      try {
        f();
        expect.unreachable();
      } catch (error) {
        expect(error).toBeInstanceOf(LinAlgError);
        expect((error as NumericError).reason).toBe('singular');
      }
    }
  });
});
