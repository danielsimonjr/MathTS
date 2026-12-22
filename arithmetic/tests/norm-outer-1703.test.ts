import { describe, it, expect } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { norm, outer } from '@danielsimonjr/mathts-arithmetic/internal';

describe('@danielsimonjr/mathts-arithmetic norm & outer parity (#1703)', () => {
  const A = [
    [1, -2, 3],
    [-4, 5, -6],
  ];

  it('supports extended matrix norms: nuc, -1, -2, -Infinity, -inf', () => {
    expect(norm(A, 'nuc') as number).toBeCloseTo(10.280901636369208, 11);
    expect(norm(A, -1) as number).toBe(5);
    expect(norm(A, -2) as number).toBeCloseTo(0.7728696356734852, 11);
    expect(norm(A, -Infinity) as number).toBe(6);
    expect(norm(A, '-inf') as number).toBe(6);
    expect(
      norm(
        [
          [Infinity, 1],
          [0, 2],
        ],
        'nuc'
      )
    ).toBe(Infinity);
    expect(
      norm(
        [
          [NaN, 1],
          [0, 2],
        ],
        -2
      )
    ).toBeNaN();
    expect(() => norm(A, 'bogus')).toThrow(/Unsupported matrix norm/);
  });

  it('supports positional axis and keepdims on 1-D and 2-D arrays', () => {
    const col2 = norm(A, 2, 0) as number[];
    expect(col2[0]).toBeCloseTo(Math.hypot(1, -4), 12);
    expect(col2[1]).toBeCloseTo(Math.hypot(-2, 5), 12);
    expect(col2[2]).toBeCloseTo(Math.hypot(3, -6), 12);

    const row1 = norm(A, 1, 1) as number[];
    expect(row1).toEqual([6, 15]);

    const rowInfKd = norm(A, Infinity, 1, true) as number[][];
    expect(rowInfKd).toEqual([[3], [6]]);

    const col1Kd = norm(A, 1, 0, true) as number[][];
    expect(col1Kd).toEqual([[5, 7, 9]]);

    // Negative axis & 1-D axis
    expect(norm(A, 1, -1)).toEqual([6, 15]);
    expect(norm([3, 4], 2, 0)).toBeCloseTo(5, 12);
    expect(norm([3, 4], 2, 0, true)).toEqual([5]);
    expect(norm([3, 4], 2, [0])).toBeCloseTo(5, 12);

    // 2-axis tuple on 2-D matrix (both [0, 1] and [1, 0])
    expect(norm(A, 1, [0, 1])).toBe(9);
    expect(norm(A, 1, [1, 0], true)).toEqual([[15]]);

    // Error branches for invalid / duplicate axis
    expect(() => norm(A, 2, 3)).toThrow(RangeError);
    expect(() => norm(A, 2, [0, 0])).toThrow(RangeError);
    expect(() => norm([3, 4], 2, [0, 1])).toThrow(RangeError);
  });

  it('supports options object on Array and DenseMatrix', () => {
    expect(norm(A, { ord: 'nuc' }) as number).toBeCloseTo(10.280901636369208, 11);
    expect(norm(A, { p: 1, axis: 1 })).toEqual([6, 15]);
    expect(norm(A, { ord: 'fro', keepdims: true })).toEqual([
      [Math.sqrt(1 + 4 + 9 + 16 + 25 + 36)],
    ]);
    expect(norm([3, 4], { keepdims: true })).toEqual([5]);

    const dm = DenseMatrix.fromArray(A);
    expect(norm(dm, { ord: 1, axis: 1 })).toEqual([6, 15]);
    expect(norm(dm, { ord: 'nuc' }) as number).toBeCloseTo(10.280901636369208, 11);
  });

  it('supports outer({ shape: "2d" }) while preserving Float64Array default', () => {
    const flat = outer([1, 2, 3], [4, 5]);
    expect(flat).toBeInstanceOf(Float64Array);
    expect(Array.from(flat)).toEqual([4, 5, 8, 10, 12, 15]);

    const flatExplicit = outer([1, 2], [3, 4], { shape: 'flat' });
    expect(flatExplicit).toBeInstanceOf(Float64Array);
    expect(Array.from(flatExplicit)).toEqual([3, 4, 6, 8]);

    const mat2d = outer([1, 2, 3], [4, 5], { shape: '2d' });
    expect(mat2d).toEqual([
      [4, 5],
      [8, 10],
      [12, 15],
    ]);
  });
});
