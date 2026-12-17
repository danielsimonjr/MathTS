import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import { describe, expect, it } from 'vitest';
import {
  differentialEvolution,
  evaluate,
  matrix,
  minimizeConstrained,
  simulatedAnnealing,
  sparse,
} from '../../../dist/index.js';

const target = (point: number[]) => {
  expect(Array.isArray(point)).toBe(true);
  return (point[0] - 0.5) ** 2 + (point[1] + 0.25) ** 2;
};

const bounds: [number, number][] = [
  [-1, 2],
  [-2, 1],
];
const start = [1, 0];
const row = [start];
const column = start.map((x) => [x]);
const anneal = { seed: 11, maxIter: 10, polish: false };
const evolution = { seed: 5, popSize: 6, maxIter: 4 };
const constraint = (x: number[]) => {
  expect(Array.isArray(x)).toBe(true);
  return x[0] + x[1] - 0.25;
};

describe('native optimizer coordinates and boxes', () => {
  for (const [label, box] of [
    ['boxed dense', matrix(bounds)],
    ['boxed sparse', sparse(bounds)],
    ['native dense', DenseMatrix.fromArray(bounds)],
    ['native sparse', SparseMatrix.fromDense(DenseMatrix.fromArray(bounds))],
  ] as const) {
    it(`reads ${label} bounds in coordinate order`, () => {
      const expected = differentialEvolution(target, bounds, evolution);
      expect(differentialEvolution(target, box, evolution)).toEqual(expected);
      expect(
        evaluate('differentialEvolution(f, box, opts)', { f: target, box, opts: evolution })
      ).toEqual(expected);
      expect(box.toArray()).toEqual(bounds);
    });
  }

  for (const [label, point] of [
    ['boxed flat', matrix(start)],
    ['boxed sparse row', sparse(row)],
    ['native dense column', DenseMatrix.fromArray(column)],
    ['native sparse column', SparseMatrix.fromDense(DenseMatrix.fromArray(column))],
  ] as const) {
    it(`preserves objective and constraint callback coordinates for a ${label} starting point`, () => {
      const original = point.toArray();
      const box = DenseMatrix.fromArray(bounds);
      const expectedAnneal = simulatedAnnealing(target, start, { ...anneal, bounds });
      const opts = { ...anneal, bounds: box };
      expect(simulatedAnnealing(target, point, opts)).toEqual(expectedAnneal);
      expect(evaluate('simulatedAnnealing(f, point, opts)', { f: target, point, opts })).toEqual(
        expectedAnneal
      );
      const constraints = { eq: [constraint], bounds: box };
      const expectedConstrained = minimizeConstrained(target, start, { eq: [constraint], bounds });
      expect(minimizeConstrained(target, point, constraints)).toEqual(expectedConstrained);
      expect(
        evaluate('minimizeConstrained(f, point, opts)', { f: target, point, opts: constraints })
      ).toEqual(expectedConstrained);
      expect(point.toArray()).toEqual(original);
    });
  }

  it('rejects non-vector starts and bounds with the wrong number of endpoints', () => {
    expect(() => simulatedAnnealing(target, matrix(bounds))).toThrow(/vector/);
    expect(() => minimizeConstrained(target, DenseMatrix.fromArray(bounds))).toThrow(/vector/);
    expect(() => differentialEvolution(target, matrix([[0, 1, 2]]))).toThrow(/endpoints/);
  });
});
