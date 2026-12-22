import { expect, it } from 'vitest';
import * as m from '../../../../dist/index.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

for (const name of ['fisherExact', 'chi2Contingency', 'mcnemar', 'cochranQ'] as const) {
  it(name + ' reads dense and sparse contingency data through both entry points', () => {
    const rows =
      name === 'cochranQ'
        ? [
            [0, 1, 0],
            [1, 1, 0],
            [0, 0, 1],
            [1, 0, 0],
          ]
        : [
            [1, 9],
            [11, 3],
          ];
    const reference = m[name](rows);
    expect(m[name](DenseMatrix.fromArray(rows))).toEqual(reference);
    expect(m.evaluate(name + '(t)', { t: m.sparse(rows) })).toEqual(reference);
  });
}
it('computes the two-sided Fisher probability and checks the table shape', () => {
  expect(
    m.fisherExact(
      m.matrix([
        [1, 9],
        [11, 3],
      ])
    ).pValue
  ).toBeCloseTo(0.00275945618522, 12);
  expect(
    m.fisherExact(
      m.matrix([
        [1, 2, 3],
        [4, 5, 6],
      ])
    ).pValue
  ).toBeCloseTo(1, 12);
  expect(() => m.fisherExact(m.matrix([[1, 2, 3]]))).toThrow(RangeError);
});
