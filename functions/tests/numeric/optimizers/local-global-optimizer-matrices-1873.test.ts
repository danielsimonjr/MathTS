import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  evaluate,
  globalMinimize,
  maximize,
  minimize,
  matrix,
  sparse,
} from '../../../src/index.js';

const cost = (point: number[]) => {
  if (!Array.isArray(point)) throw new TypeError('expected array coordinates');
  return (point[0] - 1) ** 2 + (point[1] + 2) ** 2;
};

it.each([
  ['minimize', minimize, cost],
  ['maximize', maximize, (point: number[]) => -cost(point)],
] as const)(
  '%s reads matrix starting points and preserves orientation and storage',
  (name, solve, f) => {
    const opts = { step: 0.25, tol: 1e-12 };
    const expected = solve(f, [3, 4], opts);
    expect(expected[0]).toBeCloseTo(1, 4);
    expect(expected[1]).toBeCloseTo(-2, 4);
    for (const point of [
      matrix([3, 4]),
      sparse([[3, 4]]),
      DenseMatrix.fromArray([[3], [4]]),
      SparseMatrix.fromDense(DenseMatrix.fromArray([[3, 4]])),
    ]) {
      const before = point.toArray();
      const entries =
        Array.isArray(before) && Array.isArray(before[0])
          ? before.length === 1
            ? [expected]
            : expected.map((x) => [x])
          : expected;
      for (const actual of [
        solve(f, point, opts),
        evaluate(name + '(f, point, opts)', { f, point, opts }),
      ]) {
        expect(actual).toBeInstanceOf(point.constructor);
        expect((actual as typeof point).toArray()).toEqual(entries);
      }
      expect(point.toArray()).toEqual(before);
    }
  }
);

it('globalMinimize preserves coordinate-bound pairs through direct and scoped calls', () => {
  const bounds: [number, number][] = [
    [1, 1],
    [-2, -2],
  ];
  const opts = { nHops: 2 };
  expect(globalMinimize(cost, bounds, opts)).toEqual([1, -2]);
  for (const box of [
    matrix(bounds),
    sparse(bounds),
    DenseMatrix.fromArray(bounds),
    SparseMatrix.fromDense(DenseMatrix.fromArray(bounds)),
  ]) {
    for (const actual of [
      globalMinimize(cost, box, opts),
      evaluate('globalMinimize(cost, box, opts)', { cost, box, opts }),
    ]) {
      expect(actual).toBeInstanceOf(box.constructor);
      expect((actual as typeof box).toArray()).toEqual([[1], [-2]]);
    }
    expect(box.toArray()).toEqual(bounds);
  }
  expect(() => globalMinimize(cost, matrix([[1, 2, 3]]))).toThrow(/endpoints/);
});
