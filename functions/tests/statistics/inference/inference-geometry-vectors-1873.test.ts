import { DenseMatrix, SparseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import { expect, it } from 'vitest';
import {
  dagostinoTest,
  evaluate,
  intersectLines2D,
  intersectSegments2D,
  nearestNeighbor,
  studentTTest,
  matrix,
  meanCI,
  pointInPolygon,
  sparse,
  studentTTestPaired,
} from '../../../dist/index.js';

it('keeps the polygon crossing rule for matrix query points and vertices', () => {
  const vertices = [
    [0, 0],
    [2, 0],
    [2, 2],
    [0, 2],
  ];
  const polygon = SparseMatrix.fromDense(DenseMatrix.fromArray(vertices));
  for (const [coords, inside] of [
    [[1, 1], true],
    [[0, 1], true],
    [[2, 1], false],
    [[3, 1], false],
  ] as const) {
    const point = sparse(coords.map((n) => [n]));
    expect(pointInPolygon(point, polygon)).toBe(inside);
    expect(evaluate('pointInPolygon(p, polygon)', { p: point, polygon })).toBe(inside);
  }
});

it('computes both limits of the Student-t mean interval from a matrix sample', () => {
  const x = matrix([[1, 2, 3, 4, 5]]);
  // scipy.stats.t.interval(0.95, 4, loc=3, scale=sqrt(0.5)).
  const interval = meanCI(x);
  expect(interval.estimate).toBe(3);
  expect(interval.confidence).toBe(0.95);
  expect(interval.lower).toBeCloseTo(1.0367568385224428, 9);
  expect(interval.upper).toBeCloseTo(4.963243161477557, 9);
  expect(evaluate('meanCI(x, 0.95)', { x })).toEqual(interval);
  expect(meanCI(x, 0.9)).toEqual(meanCI([1, 2, 3, 4, 5], 0.9));
});

it('matches the D’Agostino–Pearson statistic and tail probability on sparse samples', () => {
  const x = sparse([0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89].map((n) => [n]));
  const result = dagostinoTest(x);
  // scipy.stats.normaltest on the same twelve observations.
  expect(result.statistic).toBeCloseTo(11.225107777039094, 10);
  expect(result.pValue).toBeCloseTo(0.0036517313239531534, 12);
  expect(evaluate('dagostinoTest(x)', { x })).toEqual(result);
});

it('pairs native dense rows with boxed columns in the dependent-samples t-test', () => {
  const x = DenseMatrix.fromArray([[1, 3, 5, 7]]);
  const y = matrix([[1], [2], [3], [4]]);
  const result = studentTTestPaired(x, y);
  // Differences 0, 1, 2, 3 give t = 1.5 / sqrt(5/12), with three degrees of freedom.
  expect(result.statistic).toBeCloseTo(2.32379000772445, 12);
  expect(result.degreesOfFreedom).toBe(3);
  expect(result.pValue).toBeCloseTo(0.10272807885839899, 10);
  expect(evaluate('studentTTestPaired(x, y)', { x, y })).toEqual(result);
});

it('checks shape and observation count after reading matrix vectors', () => {
  const table = matrix([
    [1, 2],
    [3, 4],
  ]);
  expect(() =>
    pointInPolygon(table, [
      [0, 0],
      [2, 0],
      [0, 2],
    ])
  ).toThrow(/expected a vector/);
  expect(() => meanCI(table)).toThrow(/expected a vector/);
  expect(() => dagostinoTest(matrix([1, 2]))).toThrow(/at least 8/);
  expect(() => studentTTestPaired(matrix([1, 2]), matrix([1]))).toThrow(/same length/);
});

it('uses a matrix first sample for one-sample tests and a matrix second sample for Welch tests', () => {
  const x = sparse([[1], [2], [3], [4]]);
  const y = DenseMatrix.fromArray([[0, 1, 2, 3]]);
  const one = studentTTest(x);
  expect(one.statistic).toBeCloseTo(3.872983346207417, 12);
  expect(one.pValue).toBeCloseTo(0.030466291662170995, 12);
  expect(one.degreesOfFreedom).toBe(3);
  expect(evaluate('studentTTest(x)', { x })).toEqual(one);
  expect(studentTTest(x, 2)).toEqual(studentTTest([1, 2, 3, 4], 2));
  const two = studentTTest([1, 2, 3, 4], [0, 1, 2, 3]);
  expect(two.degreesOfFreedom).toBe(6);
  expect(studentTTest(x, y)).toEqual(two);
  expect(evaluate('studentTTest(x, y)', { x, y })).toEqual(two);
});

it('returns a crossing point in the first matrix vector’s storage and orientation', () => {
  const start = SparseMatrix.fromDense(DenseMatrix.fromArray([[0], [0]]));
  const direction = [1, 1],
    otherStart = [0, 2],
    otherDirection = [1, -1];
  for (const result of [
    intersectLines2D(start, direction, otherStart, otherDirection),
    evaluate('intersectLines2D(a,b,c,d)', {
      a: start,
      b: direction,
      c: otherStart,
      d: otherDirection,
    }),
  ]) {
    expect.assert(isSparseMatrix(result));
    expect(result.toArray()).toEqual([[1], [1]]);
  }
  const end = matrix([[2, 2]]);
  expect(intersectSegments2D([0, 0], end, [0, 2], [2, 0])).toEqual(matrix([[1, 1]]));
  expect(
    evaluate('intersectSegments2D(a,b,c,d)', { a: [0, 0], b: end, c: [0, 2], d: [2, 0] })
  ).toEqual(matrix([[1, 1]]));
  expect(intersectLines2D(start, [1, 1], [0, 1], [1, 1])).toBeNull();
  expect(intersectSegments2D(start, [1, 1], [2, 0], [2, 4])).toBeNull();
});

it('preserves the nearest point, index, and Euclidean distance in the result record', () => {
  const points = sparse([
    [0, 0],
    [3, 4],
  ]);
  const query = matrix([[2], [4]]);
  const expected = { point: [3, 4], index: 1, distance: 1 };
  expect(nearestNeighbor(points, query)).toEqual(expected);
  expect(evaluate('nearestNeighbor(points, query)', { points, query })).toEqual(expected);
});
