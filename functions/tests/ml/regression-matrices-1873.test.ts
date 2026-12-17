import { expect, it } from 'vitest';
import * as m from '../../dist/index.js';

const X = [[0], [1], [2], [3], [4], [5]];
const y = [0, 1, 0, 1, 0, 1];
for (const [name, extra] of [
  ['ols', []],
  ['ridge', [0.5]],
  ['lasso', [0.5]],
  ['elasticNet', [0.5, 0.3]],
] as const) {
  it(name + ' fits dense designs and row or column response vectors', () => {
    const expected = Reflect.apply(m[name], undefined, [X, y, ...extra]);
    for (const response of [m.matrix([y]), m.sparse(y.map((v) => [v]))]) {
      expect(Reflect.apply(m[name], undefined, [m.matrix(X), response, ...extra])).toEqual(
        expected
      );
      expect(
        m.evaluate(name + '(x,y' + extra.map((v) => ',' + v).join('') + ')', {
          x: m.sparse(X),
          y: response,
        })
      ).toEqual(expected);
    }
  });
}
it('fits logistic models and predicts with matrix rows', () => {
  const expected = m.logisticRegression(X, y);
  const model = m.logisticRegression(m.sparse(X), m.matrix([y]));
  expect(model.predictProba(m.matrix(X))).toEqual(expected.predictProba(X));
  expect(model.predict(m.sparse(X))).toEqual(expected.predict(X));
  expect(() =>
    m.ols(
      m.matrix(X),
      m.matrix([
        [1, 2],
        [3, 4],
      ])
    )
  ).toThrow(/vector/);
});
