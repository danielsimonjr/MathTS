import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';
it('fits a normal distribution and a Gaussian density to matrix samples', () => {
  const samples = [0, 1, 2, 3],
    x = m.sparse(samples.map((v) => [v]));
  expect(m.evaluate('fitDistribution("normal",x)', { x })).toEqual(
    m.fitDistribution('normal', samples)
  );
  const model = m.gaussianKDE(x);
  const reference = m.gaussianKDE(samples);
  expect(model.bandwidth).toBeCloseTo(reference.bandwidth, 14);
  expect(model.evaluate(x).toArray()).toEqual(reference.evaluate(samples).map((v) => [v]));
  const expr = invokeRuntime(m.evaluate, 'gaussianKDE(x)', { x }) as typeof model;
  expect(expr.evaluate([0, 2])).toEqual(reference.evaluate([0, 2]));
});
it('adjusts p-values in input order and performs Tukey comparisons between rows', () => {
  const p = m.matrix([[0.01, 0.2, 0.04]]);
  expect(m.multipleTest(p, 'bonferroni').toArray()).toEqual([[0.03, 0.6000000000000001, 0.12]]);
  expect(m.evaluate('multipleTest(p)', { p })).toEqual(m.multipleTest(p, 'bh'));
  const groups = [
      [1, 2, 3],
      [5, 6, 8],
      [4, 2, 3],
    ],
    g = m.sparse(groups);
  expect(m.tukeyHSD(g)).toEqual(m.tukeyHSD(groups));
  expect(m.evaluate('tukeyHSD(g)', { g })).toEqual(m.tukeyHSD(groups));
});
