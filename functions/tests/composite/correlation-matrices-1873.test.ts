import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
const x = [1, 2, 2, 4, 5],
  y = [5, 4, 3, 2, 1];
for (const name of [
  'spearman',
  'kendallTau',
  'linregress',
  'pearsonr',
  'spearmanr',
  'kendalltau',
  'kendallTauTest',
  'linearRegression',
] as const) {
  it(name + ' preserves its statistic on tied samples across matrix orientations', () => {
    const expected = m[name](x, y);
    const b = m.sparse(y.map((v) => [v]));
    expect(m[name](DenseMatrix.fromArray([x]), b)).toEqual(expected);
    expect(m.evaluate(name + '(a,b)', { a: m.matrix([x]), b })).toEqual(expected);
  });
}
it('computes the rank correlation for exactly reversed ranks', () => {
  expect(m.spearman(m.matrix([[4, 3, 2, 1]]), m.sparse([[1], [2], [3], [4]]))).toBe(-1);
});
