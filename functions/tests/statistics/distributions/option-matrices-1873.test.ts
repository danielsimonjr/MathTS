import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

const cov = [
  [1, 0],
  [0, 1],
];
const opts = { seed: 24 };
for (const box of [m.matrix, m.sparse]) {
  it('reproduces seeded draws in the requested storage', () => {
    const v = box([[2], [3]]);
    const table = box(cov);
    const normal = m.mvnSample([2, 3], cov, 3, opts);
    const dirichlet = m.dirichletSample([2, 3], 3, opts);
    const wishart = m.wishartSample(4, cov, 3, opts);
    expect(m.mvnSample(v, table, 3, opts).toArray()).toEqual(normal);
    expect(m.dirichletSample(v, 3, opts).toArray()).toEqual(dirichlet);
    expect(m.wishartSample(4, table, 3, opts).map((x) => x.toArray())).toEqual(wishart);
    const scope = { v, table, opts };
    for (const [expr, expected] of [
      ['mvnSample(v,table,3,opts)', normal],
      ['dirichletSample(v,3,opts)', dirichlet],
    ] as const) {
      const result = invokeRuntime(m.evaluate, expr, scope) as typeof table;
      expect(result.toArray()).toEqual(expected);
      expect(result.storage()).toBe(table.storage());
    }
    const samples = invokeRuntime(
      m.evaluate,
      'wishartSample(4,table,3,opts)',
      scope
    ) as (typeof table)[];
    expect(samples.map((x) => x.toArray())).toEqual(wishart);
  });
}
it('fits the same Poisson model from a matrix response', () => {
  const X = [[1], [2], [3], [4], [5]],
    y = [1, 2, 3, 5, 8];
  const opts = { family: 'poisson' } as const;
  const expected = m.glm(X, y, opts);
  const fit = invokeRuntime(m.evaluate, 'glm(X,y,opts)', {
    X: m.matrix(X),
    y: m.matrix(y),
    opts,
  }) as typeof expected;
  expect(fit.coefficients).toEqual(expected.coefficients);
  expect(fit.predict([[2.5]])).toEqual(expected.predict([[2.5]]));
});
