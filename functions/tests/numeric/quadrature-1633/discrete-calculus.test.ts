/**
 * Differential and edge-case tests for Issue #1633 (FN-NUM-1):
 * `differences` (order, axis, prepend, append), `ediff1d`, `gradient` (N-D, edgeOrder 1/2,
 * axis, per-axis spacing), `gradientSymbolic` (symbolic vector without scope), and MATLAB `del2`.
 *
 * Reference values pinned from NumPy 2.5.5 via `./generate-ref-fixtures.py`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import {
  del2,
  diff,
  differences,
  ediff1d,
  evaluate,
  gradient,
  gradientSymbolic,
  matrix,
} from '../../../src/index.js';

interface RefFixture {
  differences: {
    d1_prepend_append: number[];
    d2_prepend_append: number[];
    d0_with_prepend: number[];
    d2_2d_axis0: number[][];
    d1_2d_axis1_prepend: number[][];
    d1_3d_axis1: number[][][];
  };
  ediff1d: {
    basic_1d: number[];
    nd_begin_end: number[];
    empty_with_pads: number[];
    single_with_pads: number[];
  };
  gradient: {
    g1d_uneven_eo1: number[];
    g1d_uneven_eo2: number[];
    g1d_cubic_eo2: number[];
    g2d_uniform_eo1: number[][][];
    g2d_mixed_spacing_eo2: number[][][];
    g2d_axis0_only: number[][];
    g3d_default: number[][][][];
  };
  del2: {
    matlab_doc_1d: number[];
    uneven_1d_cubic: number[];
    quadratic_2d: number[][];
    nonuniform_2d: number[][];
    quadratic_3d: number[][][];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./parity-1633-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectNestedClose(actual: unknown, expected: unknown, tol = 1e-12): void {
  if (typeof expected === 'number') {
    expect(typeof actual).toBe('number');
    expect(Math.abs((actual as number) - expected)).toBeLessThanOrEqual(
      tol * Math.max(1, Math.abs(expected))
    );
    return;
  }
  expect(Array.isArray(actual)).toBe(true);
  expect(Array.isArray(expected)).toBe(true);
  const aArr = actual as unknown[];
  const eArr = expected as unknown[];
  expect(aArr.length).toBe(eArr.length);
  for (let i = 0; i < eArr.length; i++) {
    expectNestedClose(aArr[i], eArr[i], tol);
  }
}

describe('#1633 discrete calculus: differences, ediff1d, gradient, gradientSymbolic, del2', () => {
  describe('differences (numpy.diff parity) while keeping mathjs diff untouched', () => {
    it('matches NumPy diff on prepend, append, n=0, and 2-D/3-D axes', () => {
      expect(differences([1, 2, 4, 7], { n: 1, prepend: 0, append: 10 })).toEqual(
        ref.differences.d1_prepend_append
      );
      expect(differences([1, 4, 9, 16], { n: 2, prepend: 0, append: 25 })).toEqual(
        ref.differences.d2_prepend_append
      );
      expect(differences([1, 2, 3], { n: 0, prepend: 0 })).toEqual(ref.differences.d0_with_prepend);
      expect(
        differences(
          [
            [1, 2, 3],
            [4, 6, 9],
            [9, 13, 18],
          ],
          2,
          0
        )
      ).toEqual(ref.differences.d2_2d_axis0);
      expect(
        differences(
          [
            [1, 3, 6],
            [2, 5, 9],
          ],
          { n: 1, axis: 1, prepend: 0 }
        )
      ).toEqual(ref.differences.d1_2d_axis1_prepend);
      expect(
        differences(
          [
            [
              [1, 2],
              [4, 6],
              [9, 12],
            ],
            [
              [2, 3],
              [5, 7],
              [10, 13],
            ],
          ],
          1,
          1
        )
      ).toEqual(ref.differences.d1_3d_axis1);

      // Array prepend matching shape along non-axis dims
      expect(
        differences(
          [
            [1, 3],
            [2, 5],
          ],
          { axis: 1, prepend: [[0], [0]] }
        )
      ).toEqual([
        [1, 2],
        [2, 3],
      ]);

      // Mathjs compat diff stays untouched (2nd arg is dimension)
      expect(diff([1, 4, 9, 16])).toEqual([3, 5, 7]);
      expect(() => diff([1, 4, 9, 16], 2)).toThrow();
    });

    it('preserves 1-D VectorMatrix storage and validates edge cases', () => {
      const col = SparseMatrix.fromDense(DenseMatrix.fromArray([[1], [4], [9], [16]]));
      const out = differences(col, { n: 1, prepend: 0 });
      expect(out).toBeInstanceOf(SparseMatrix);
      expect(out.toArray()).toEqual([[1], [3], [5], [7]]);

      expect(differences([], 1)).toEqual([]);
      expect(differences([1, 2], 5)).toEqual([]);
      expect(() => differences([1, 2], -1)).toThrow(RangeError);
      expect(() => differences([1, 2], { axis: 2 })).toThrow(RangeError);
      expect(() => invokeRuntime(differences, [1, 2], { badKey: 1 })).toThrow(TypeError);
    });
  });

  describe('ediff1d (numpy.ediff1d)', () => {
    it('matches NumPy ediff1d on 1-D, 2-D, empty, single-element, positional and option forms', () => {
      expect(ediff1d([1, 2, 4, 7, 0])).toEqual(ref.ediff1d.basic_1d);
      expect(
        ediff1d(
          [
            [1, 2],
            [4, 7],
          ],
          [99, 100],
          -9
        )
      ).toEqual(ref.ediff1d.nd_begin_end);
      expect(
        ediff1d(
          [
            [1, 2],
            [4, 7],
          ],
          { toEnd: [99, 100], toBegin: -9 }
        )
      ).toEqual(ref.ediff1d.nd_begin_end);
      expect(ediff1d([], 2, 1)).toEqual(ref.ediff1d.empty_with_pads);
      expect(ediff1d([5], { toEnd: [8], toBegin: [1, 2] })).toEqual(ref.ediff1d.single_with_pads);
      expect(
        ediff1d(
          matrix([
            [1, 2],
            [4, 7],
          ])
        )
      ).toEqual([1, 2, 3]);
    });

    it('rejects invalid input types and unknown options', () => {
      expect(() => invokeRuntime(ediff1d, 'bad')).toThrow(TypeError);
      expect(() => invokeRuntime(ediff1d, [1, 2], { unknown: 1 })).toThrow(TypeError);
    });
  });

  describe('gradient (N-D + edgeOrder) and gradientSymbolic (symbolic vector without scope)', () => {
    it('matches NumPy gradient across 1-D, 2-D, 3-D, uneven grids, and edgeOrder 1 & 2', () => {
      expectNestedClose(
        gradient([0, 1, 9, 25], [0, 1, 3, 5], { edgeOrder: 1 }),
        ref.gradient.g1d_uneven_eo1
      );
      expectNestedClose(
        gradient([0, 1, 9, 25], [0, 1, 3, 5], { edgeOrder: 2 }),
        ref.gradient.g1d_uneven_eo2
      );
      const xCubic = [0, 0.5, 1.5, 3.0, 5.0];
      expectNestedClose(
        gradient(
          xCubic.map((x) => x ** 3),
          xCubic,
          { edgeOrder: 2 }
        ),
        ref.gradient.g1d_cubic_eo2
      );
      expectNestedClose(
        gradient([
          [1, 2, 6],
          [3, 4, 5],
          [7, 8, 12],
        ]),
        ref.gradient.g2d_uniform_eo1
      );
      expectNestedClose(
        gradient(
          [
            [1, 2, 6],
            [3, 4, 5],
            [7, 8, 12],
          ],
          2.0,
          [0.0, 1.0, 4.0],
          { edgeOrder: 2 }
        ),
        ref.gradient.g2d_mixed_spacing_eo2
      );
      expectNestedClose(
        gradient(
          [
            [1, 2, 6],
            [3, 4, 5],
            [7, 8, 12],
          ],
          0.5,
          { axis: 0 }
        ),
        ref.gradient.g2d_axis0_only
      );

      // 3-D gradient
      const arr3d: number[][][] = [];
      let idx = 0;
      for (let i = 0; i < 2; i++) {
        const plane: number[][] = [];
        for (let j = 0; j < 3; j++) {
          const row: number[] = [];
          for (let k = 0; k < 4; k++) {
            row.push(idx * idx);
            idx++;
          }
          plane.push(row);
        }
        arr3d.push(plane);
      }
      expectNestedClose(gradient(arr3d), ref.gradient.g3d_default);
    });

    it('supports symbolic gradient vector without scope in gradientSymbolic', () => {
      const sym = gradientSymbolic('x^2 + 3*x*y + y^3', ['x', 'y']);
      expect(sym).toHaveLength(2);
      // Verify numerically at sample point (2, 5)
      expect(Number(evaluate(sym[0], { x: 2, y: 5 }))).toBeCloseTo(2 * 2 + 3 * 5, 12);
      expect(Number(evaluate(sym[1], { x: 2, y: 5 }))).toBeCloseTo(3 * 2 + 3 * 25, 12);

      // Numeric scope form still works identically
      const numGrad = gradientSymbolic('x^2 + y^2', ['x', 'y'], { x: 3, y: 4 });
      expect(numGrad[0]).toBeCloseTo(6, 7);
      expect(numGrad[1]).toBeCloseTo(8, 7);
      expect(() => invokeRuntime(gradientSymbolic, 123, ['x'])).toThrow(TypeError);
    });

    it('rejects too-small arrays for edgeOrder and unknown options', () => {
      expect(() => gradient([1, 2], { edgeOrder: 2 })).toThrow(RangeError);
      expect(() => gradient([1])).toThrow(RangeError);
      expect(() => invokeRuntime(gradient, [1, 2, 3], { bogus: 1 })).toThrow(TypeError);
    });
  });

  describe('del2 (MATLAB discrete Laplacian)', () => {
    it('matches MATLAB del2 on 1-D, 2-D, 3-D uniform and non-uniform grids', () => {
      expectNestedClose(del2([1, 3, 6, 10, 16, 18, 29]), ref.del2.matlab_doc_1d);

      const xs = [0, 0.5, 1.5, 2.0, 3.5];
      expectNestedClose(
        del2(
          xs.map((x) => x ** 3 - 2 * x ** 2 + 1),
          xs
        ),
        ref.del2.uneven_1d_cubic
      );

      const grid2d = [0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((x) => x * x + y * y));
      expectNestedClose(del2(grid2d), ref.del2.quadratic_2d);
      // 4 * del2(x^2 + y^2) === 4 everywhere
      expectNestedClose(
        (del2(grid2d) as number[][]).map((r) => r.map((v) => 4 * v)),
        Array.from({ length: 4 }, () => [4, 4, 4, 4])
      );

      const xNu = [0, 0.5, 1.5, 3.0];
      const yNu = [0, 1.0, 2.5, 4.0];
      const uNu = yNu.map((y) => xNu.map((x) => x * x + 2 * y * y));
      // MATLAB arg order: del2(U, hx, hy) where hx is columns and hy is rows
      expectNestedClose(del2(uNu, xNu, yNu), ref.del2.nonuniform_2d);

      const grid3d = [0, 1, 2, 3].map((x) =>
        [0, 1, 2, 3].map((y) => [0, 1, 2, 3].map((z) => x * x + y * y + z * z))
      );
      expectNestedClose(del2(grid3d), ref.del2.quadratic_3d);
      // 6 * del2(x^2 + y^2 + z^2) === 6 everywhere
      expect((del2(grid3d) as number[][][])[1][1][1] * 6).toBeCloseTo(6, 12);
    });

    it('handles short arrays, Matrix inputs, scalar h, and rejects invalid spacing counts', () => {
      expect(del2([1, 2])).toEqual([0, 0]);
      expect(del2([0, 1, 4])).toEqual([0.5, 0.5, 0.5]);
      expectNestedClose(
        del2(
          matrix([
            [0, 1, 4],
            [1, 2, 5],
            [4, 5, 8],
          ]),
          0.5
        ),
        [
          [4, 4, 4],
          [4, 4, 4],
          [4, 4, 4],
        ]
      );
      expect(() =>
        del2(
          [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 9],
          ],
          [0, 1, 2]
        )
      ).toThrow(RangeError);
      expect(() => invokeRuntime(del2, 'bad')).toThrow(TypeError);
    });
  });
});
