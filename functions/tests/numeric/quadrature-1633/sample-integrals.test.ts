/**
 * Differential and edge-case tests for Issue #1633 (FN-NUM-1):
 * Sample-array integrators `trapezoid`, `trapz`, `simpson`, `simpsonSamples`,
 * `cumulativeSimpson`, `romb`, and `romberg`.
 *
 * Reference values pinned from NumPy 2.5.5 and SciPy 1.18.1 via `./generate-ref-fixtures.py`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { invokeRuntime } from '../../helpers/runtime-call.js';
import {
  cumulativeSimpson,
  matrix,
  romb,
  romberg,
  simpson,
  simpsonSamples,
  trapezoid,
  trapz,
} from '../../../src/index.js';

interface RefFixture {
  trapezoid: {
    t1d_dx: number;
    t1d_uneven: number;
    t2d_axis0: number[];
    t2d_axis1: number[];
    t2d_x: number[];
  };
  simpson: {
    odd_uniform: number;
    even_uniform_4: number;
    even_uniform_10_cube: number;
    odd_uneven: number;
    even_uneven: number;
    two_points: number;
    s2d_axis0: number[];
  };
  cumulative_simpson: {
    uniform_no_init: number[];
    uniform_init0: number[];
    uniform_init5: number[];
    uneven_even_n: number[];
    uneven_odd_n: number[];
    len2: number[];
    c2d_axis1: number[][];
  };
  romb: {
    r5_quad: number;
    r9_sin: number;
    r17_exp: number;
    r2d_axis1: number[];
  };
}

const ref = JSON.parse(
  readFileSync(new URL('./parity-1633-ref.json', import.meta.url), 'utf8')
) as RefFixture;

function expectArrayClose(actual: number[], expected: number[], tol = 1e-12): void {
  expect(actual.length).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expect(Math.abs(actual[i] - expected[i])).toBeLessThanOrEqual(
      tol * Math.max(1, Math.abs(expected[i]))
    );
  }
}

describe('#1633 sample-array integrators: trapezoid, trapz, simpson, cumulativeSimpson, romb', () => {
  describe('trapezoid and upgraded trapz', () => {
    it('matches NumPy trapezoid on 1-D dx, non-uniform x, and 2-D axes', () => {
      expect(trapezoid([1, 2, 3], 0.5)).toBeCloseTo(ref.trapezoid.t1d_dx, 12);
      expect(trapz([1, 2, 3], 0.5)).toBeCloseTo(ref.trapezoid.t1d_dx, 12);

      expect(trapezoid([0, 1, 4, 9], [0, 0.5, 2.0, 3.0])).toBeCloseTo(ref.trapezoid.t1d_uneven, 12);
      expectArrayClose(
        trapezoid(
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
          { axis: 0 }
        ) as number[],
        ref.trapezoid.t2d_axis0
      );
      expectArrayClose(
        trapz(
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
          { axis: 0 }
        ) as number[],
        ref.trapezoid.t2d_axis0
      );
      expectArrayClose(
        trapezoid(
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
          { dx: 0.5, axis: 1 }
        ) as number[],
        ref.trapezoid.t2d_axis1
      );
      expectArrayClose(
        trapezoid(
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
          [0, 1, 4],
          { axis: 1 }
        ) as number[],
        ref.trapezoid.t2d_x
      );
    });

    it('handles empty/single-element inputs, Matrix inputs, NaN, and invalid arguments', () => {
      expect(trapezoid([])).toBe(0);
      expect(trapezoid([42])).toBe(0);
      expect(trapezoid([1, NaN, 3])).toBeNaN();
      expect(
        trapezoid(
          DenseMatrix.fromArray([
            [1, 2, 3],
            [4, 5, 6],
          ]),
          { axis: 0 }
        )
      ).toEqual([2.5, 3.5, 4.5]);
      expect(() => invokeRuntime(trapezoid, 'bad')).toThrow(TypeError);
      expect(() => trapezoid([1, 2], [0, 1, 2])).toThrow(RangeError);
      expect(() => trapezoid([1, 2], { axis: 3 })).toThrow(RangeError);
      expect(() => invokeRuntime(trapezoid, [1, 2], { badKey: 1 })).toThrow(TypeError);
    });
  });

  describe('simpson sample-array overload and simpsonSamples', () => {
    it('matches SciPy 1.18.1 on odd, even, uniform, non-uniform, and 2-D inputs', () => {
      expect(simpson([0, 1, 4, 9, 16], 0.5)).toBeCloseTo(ref.simpson.odd_uniform, 12);
      expect(simpsonSamples([0, 1, 4, 9, 16], { dx: 0.5 })).toBeCloseTo(
        ref.simpson.odd_uniform,
        12
      );
      expect(simpson([0, 1, 4, 9], 1)).toBeCloseTo(ref.simpson.even_uniform_4, 12);

      const x10 = Array.from({ length: 10 }, (_, i) => i);
      const y10 = x10.map((v) => v ** 3);
      expect(simpson(y10, x10)).toBeCloseTo(ref.simpson.even_uniform_10_cube, 12);

      expect(simpson([0, 0.25, 2.25, 9, 25], [0, 0.5, 1.5, 3, 5])).toBeCloseTo(
        ref.simpson.odd_uneven,
        12
      );
      expect(simpson([1, 2.5, 4, 9.5, 12, 20], [0, 0.4, 1.1, 2.3, 3.0, 4.5])).toBeCloseTo(
        ref.simpson.even_uneven,
        12
      );
      expect(simpson([1, 5], [0, 2])).toBeCloseTo(ref.simpson.two_points, 12);
      expectArrayClose(
        simpson(
          [
            [0, 1],
            [1, 2],
            [4, 5],
            [9, 10],
          ],
          0.5,
          { axis: 0 }
        ) as number[],
        ref.simpson.s2d_axis0
      );
    });

    it('preserves function form and handles edge cases and bad types', () => {
      expect(simpson((x) => x * x, 0, 1)).toBeCloseTo(1 / 3, 10);
      expect(simpson([])).toBe(0);
      expect(simpson([7])).toBe(0);
      expect(simpson(matrix([0, 1, 4]), matrix([0, 1, 2]))).toBeCloseTo(8 / 3, 12);
      expect(() => invokeRuntime(simpson, 123)).toThrow(TypeError);
      expect(() => invokeRuntime(simpson, (x: number) => x, 'a', 1)).toThrow(TypeError);
    });
  });

  describe('cumulativeSimpson', () => {
    it('matches SciPy 1.18.1 across uniform, non-uniform, initial, length-2, and 2-D cases', () => {
      expectArrayClose(cumulativeSimpson([0, 1, 4, 9, 16]), ref.cumulative_simpson.uniform_no_init);
      expectArrayClose(
        cumulativeSimpson([0, 1, 4, 9, 16], { dx: 0.5, initial: 0 }),
        ref.cumulative_simpson.uniform_init0
      );
      expectArrayClose(
        cumulativeSimpson([0, 1, 4, 9], { dx: 1, initial: 5.5 }),
        ref.cumulative_simpson.uniform_init5
      );
      expectArrayClose(
        cumulativeSimpson([1, 2.5, 4, 9.5, 12, 20], {
          x: [0, 0.4, 1.1, 2.3, 3.0, 4.5],
          initial: 0,
        }),
        ref.cumulative_simpson.uneven_even_n
      );
      expectArrayClose(
        cumulativeSimpson([0, 0.5, 2, 6, 12.5], [0, 0.5, 1.5, 2.5, 4.0]),
        ref.cumulative_simpson.uneven_odd_n
      );
      expectArrayClose(
        cumulativeSimpson([2, 6], { dx: 0.5, initial: 1 }),
        ref.cumulative_simpson.len2
      );
      const c2d = cumulativeSimpson(
        [
          [0, 1, 4, 9],
          [1, 2, 3, 4],
        ],
        { dx: 0.5, axis: 1, initial: 0 }
      ) as number[][];
      expectArrayClose(c2d[0], ref.cumulative_simpson.c2d_axis1[0]);
      expectArrayClose(c2d[1], ref.cumulative_simpson.c2d_axis1[1]);
    });

    it('handles length 1 and rejects empty, non-increasing x, and bad options', () => {
      expect(cumulativeSimpson([5])).toEqual([]);
      expect(cumulativeSimpson([5], { initial: 0 })).toEqual([0]);
      expect(() => cumulativeSimpson([])).toThrow(RangeError);
      expect(() => cumulativeSimpson([1, 2, 3], { x: [0, 2, 1] })).toThrow(RangeError);
      expect(() => invokeRuntime(cumulativeSimpson, [1, 2, 3], { unknown: 1 })).toThrow(TypeError);
    });
  });

  describe('romb and sample-array romberg overload', () => {
    it('matches SciPy 1.18.1 on 1-D and 2-D arrays of length 2^k + 1', () => {
      expect(romb([0, 1, 4, 9, 16], 1)).toBeCloseTo(ref.romb.r5_quad, 12);
      expect(romberg([0, 1, 4, 9, 16], 1)).toBeCloseTo(ref.romb.r5_quad, 12);

      const sin9 = Array.from({ length: 9 }, (_, i) => Math.sin((i * Math.PI) / 8));
      expect(romb(sin9, Math.PI / 8)).toBeCloseTo(ref.romb.r9_sin, 12);

      const exp17 = Array.from({ length: 17 }, (_, i) => Math.exp((2 * i) / 16));
      expect(romb(exp17, 2 / 16)).toBeCloseTo(ref.romb.r17_exp, 12);

      expectArrayClose(
        romb(
          [
            [0, 1, 4, 9, 16],
            [1, 1, 1, 1, 1],
          ],
          { dx: 0.5, axis: 1 }
        ) as number[],
        ref.romb.r2d_axis1
      );
    });

    it('handles length-1 samples, preserves function romberg, and rejects non-(2^k+1) lengths', () => {
      expect(romb([42])).toBe(0);
      expect(romberg(Math.sin, 0, Math.PI)).toBeCloseTo(2, 10);
      expect(() => romb([])).toThrow(RangeError);
      expect(() => romb([0, 1, 2, 3])).toThrow(RangeError);
      expect(() => invokeRuntime(romb, [0, 1, 4], { bad: 1 })).toThrow(TypeError);
      expect(() => invokeRuntime(romberg, 'bad')).toThrow(TypeError);
    });
  });
});
