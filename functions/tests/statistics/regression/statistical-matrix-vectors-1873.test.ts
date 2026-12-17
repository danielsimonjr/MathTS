import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';

const a = [1, 2, 6],
  b = [2, 3, 1];
for (const name of [
  'weightedMean',
  'weightedVariance',
  'weightedMedian',
  'weightedQuantile',
  'cohensD',
  'hedgesG',
  'glassDelta',
  'rankBiserial',
] as const) {
  it(name + ' reads samples and weights across dense and sparse orientations', () => {
    const extra =
      name === 'weightedQuantile' ? [0.5] : name === 'weightedVariance' ? [{ ddof: 1 }] : [];
    const args = [a, b, ...extra];
    const expected = Reflect.apply(m[name], undefined, args);
    const scope = { a: m.matrix([a]), b: m.sparse(b.map((x) => [x])), opt: extra[0] };
    const expr = name + '(a,b' + (extra.length ? ',opt' : '') + ')';
    expect(m.evaluate(expr, scope)).toBe(expected);
    expect(
      Reflect.apply(m[name], undefined, [
        DenseMatrix.fromArray([a]),
        SparseMatrix.fromDense(DenseMatrix.fromArray(b.map((x) => [x]))),
        ...extra,
      ])
    ).toBe(expected);
  });
}
it('treats rows of a matrix as groups for eta squared', () => {
  const expected = m.etaSquared([a, b]);
  expect(m.etaSquared(m.sparse([a, b]))).toBe(expected);
  expect(m.evaluate('etaSquared([[1,2,6],[2,3,1]])')).toBe(expected);
  expect(() =>
    m.weightedMean(
      m.matrix([
        [1, 2],
        [3, 4],
      ]),
      b
    )
  ).toThrow(/vector/);
});

for (const name of ['circmean', 'circstd', 'circvar'] as const) {
  it(name + ' treats a row and column as angular samples in degrees', () => {
    const samples = [350, 5, 15],
      options = { high: 360 };
    const expected = m[name](samples, options);
    for (const angles of [
      m.matrix([samples]),
      m.sparse(samples.map((x) => [x])),
      DenseMatrix.fromArray([samples]),
    ]) {
      expect(m[name](angles, options)).toBeCloseTo(expected, 14);
      expect(m.evaluate(name + '(angles, options)', { angles, options })).toBeCloseTo(expected, 14);
    }
  });
}

it('reads matrix time series and returns partial correlations in sample orientation', () => {
  const samples = [1, 4, 2, 6, 3, 7, 2, 1, 4, 2, 5, 1];
  const x = m.sparse(samples.map((v) => [v]));
  expect(m.ljungBox(x, 2)).toEqual(m.ljungBox(samples, 2));
  expect(m.evaluate('ljungBox(x,2)', { x })).toEqual(m.ljungBox(samples, 2));
  expect(m.evaluate('durbinWatson(x)', { x })).toBe(m.durbinWatson(samples));
  expect(m.evaluate('adfuller(x,1)', { x })).toEqual(m.adfuller(samples, 1));
  expect(m.pacf(x, 2).toArray()).toEqual(m.pacf(samples, 2).map((v) => [v]));
  expect(m.evaluate('pacf(x,2)', { x })).toEqual(m.pacf(x, 2));
});
it('uses the same quantiles and NaN policy for a rectangular matrix and its entries', () => {
  const x = m.matrix([
    [1, NaN],
    [2, 3],
  ]);
  expect(m.iqr(x)).toBeNaN();
  expect(m.iqr(x, { skipNaN: true })).toBe(1);
  expect(m.evaluate('iqr(x,options)', { x, options: { skipNaN: true } })).toBe(1);
});
