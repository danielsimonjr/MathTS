/**
 * Issue #1637: linear and quadratic assignment.
 *
 * Expected values: assignment-1637-ref.json, written by assignment-1637-ref.py with SciPy 1.18.1.
 * The random costs have a unique optimum, so rows and columns are compared, not only the total.
 */

import { describe, it, expect } from 'vitest';
import { hungarian, linearSumAssignment, quadraticAssignment } from '../../../src/index.js';
import ref from './assignment-1637-ref.json';

describe('linearSumAssignment', () => {
  it('equals SciPy for both directions, rectangular shapes and forbidden pairs', () => {
    for (const q of ref.linear) {
      for (const maximize of [false, true]) {
        const cost = q.cost.map((row) => row.slice());
        for (const [i, j] of q.forbidden ?? []) cost[i][j] = maximize ? -Infinity : Infinity;
        const expected = maximize ? q.max : q.min;
        const r = linearSumAssignment(cost, { maximize });
        expect(r.rowInd).toEqual(expected.row);
        expect(r.colInd).toEqual(expected.col);
        expect(r.cost).toBeCloseTo(expected.cost, 10);
        const h = hungarian(cost, { maximize });
        expect(h.cost).toBeCloseTo(expected.cost, 10);
        expect(expected.row.map((i) => h.assignment[i])).toEqual(expected.col);
      }
    }
  });

  it('handles empty, NaN, infeasible and malformed input', () => {
    expect(linearSumAssignment([])).toEqual({ rowInd: [], colInd: [], cost: 0 });
    expect(() => linearSumAssignment([[1, NaN]])).toThrow(RangeError);
    expect(() => linearSumAssignment([[1, -Infinity]])).toThrow(RangeError);
    expect(() =>
      linearSumAssignment([
        [1, Infinity],
        [2, Infinity],
      ])
    ).toThrow(RangeError);
    expect(() => linearSumAssignment([[1, 2], [3]])).toThrow();
    expect(() => linearSumAssignment([[1]], { max: true } as object)).toThrow(TypeError);
  });
});

describe('quadraticAssignment', () => {
  it('faq equals SciPy', () => {
    for (const q of ref.quadratic) {
      for (const [maximize, expected] of [
        [false, q.min],
        [true, q.max],
      ] as const) {
        const r = quadraticAssignment(q.A, q.B, { maximize });
        expect(r.colInd).toEqual(expected.col);
        expect(r.fun).toBeCloseTo(expected.fun, 9);
        expect(r.nit).toBe(expected.nit);
      }
      const p = quadraticAssignment(q.A, q.B, {
        partialMatch: q.partial.match.map(([i, j]) => [i, j] as const),
      });
      expect(p.colInd).toEqual(q.partial.col);
      expect(p.fun).toBeCloseTo(q.partial.fun, 9);
    }
  });

  it('2opt ends at a permutation that no swap improves, never below the exact optimum', () => {
    for (const q of ref.quadratic) {
      const r = quadraticAssignment(q.A, q.B, { method: '2opt' });
      const value = (p: number[]): number =>
        p.reduce((s, pi, i) => s + p.reduce((t, pj, j) => t + q.A[i][j] * q.B[pi][pj], 0), 0);
      expect(r.fun).toBeCloseTo(value(r.colInd), 9);
      for (let i = 0; i < r.colInd.length; i++) {
        for (let j = 0; j < i; j++) {
          const p = r.colInd.slice();
          [p[i], p[j]] = [p[j], p[i]];
          expect(value(p)).toBeGreaterThanOrEqual(r.fun - 1e-9);
        }
      }
      if (q.exact) {
        expect(r.fun).toBeGreaterThanOrEqual(q.exact[0] - 1e-9);
        // Restarts reach the exact optimum of the small problems.
        const best = Math.max(
          ...Array.from(
            { length: 60 },
            (_, seed) => quadraticAssignment(q.A, q.B, { method: '2opt', maximize: true, seed }).fun
          )
        );
        expect(best).toBeCloseTo(q.exact[1], 9);
      }
    }
  });

  it('recovers a relabelled graph and checks its input', () => {
    const A = [
      [0, 1, 2],
      [1, 0, 3],
      [2, 3, 0],
    ];
    const B = [
      [0, 1, 3],
      [1, 0, 2],
      [3, 2, 0],
    ];
    expect(quadraticAssignment(A, B, { maximize: true }).colInd).toEqual([1, 0, 2]);
    expect(
      quadraticAssignment(A, B, { maximize: true, P0: 'randomized', shuffleInput: true, seed: 3 })
        .fun
    ).toBe(28);
    expect(quadraticAssignment([], []).colInd).toEqual([]);
    expect(() => quadraticAssignment(A, [[1]])).toThrow(RangeError);
    expect(() => quadraticAssignment([[NaN]], [[1]])).toThrow(RangeError);
    expect(() =>
      quadraticAssignment(A, B, {
        partialMatch: [
          [0, 0],
          [0, 1],
        ],
      })
    ).toThrow(RangeError);
    expect(() => quadraticAssignment(A, B, { method: 'exact' as 'faq' })).toThrow(TypeError);
  });
});
