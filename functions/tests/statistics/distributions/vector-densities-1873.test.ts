import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

it('reads a dense row point, sparse column mean and sparse covariance', () => {
  const x = DenseMatrix.fromArray([[0, 0]]),
    mu = m.sparse([[0], [0]]),
    cov = m.sparse([
      [4, 0],
      [0, 9],
    ]);
  const expected = 1 / (12 * Math.PI);
  expect(m.mvnPdf(x, mu, cov)).toBeCloseTo(expected, 14);
  expect(m.evaluate('mvnPdf(x,mu,cov)', { x, mu, cov })).toBeCloseTo(expected, 14);
  expect(m.mvnPdf(0, 0, 1)).toBeCloseTo(1 / Math.sqrt(2 * Math.PI), 14);
});
it('evaluates a Dirichlet density with matrix points and concentration parameters', () => {
  const x = m.matrix([[0.25, 0.75]]),
    a = m.sparse([[2], [2]]);
  expect(m.dirichletPdf(x, a)).toBeCloseTo(6 * 0.25 * 0.75, 14);
  expect(m.evaluate('dirichletPdf(x,a)', { x, a })).toBeCloseTo(6 * 0.25 * 0.75, 14);
  expect(() => m.dirichletPdf(m.matrix([[0.4, 0.4]]), a)).toThrow(/sum to 1/);
});
it('the generalized hypergeometric series accepts vector parameters in either orientation', () => {
  const a = m.sparse([[2], [3]]),
    b = DenseMatrix.fromArray([[3, 2]]);
  expect(m.pFq(a, b, 0.5)).toBeCloseTo(Math.exp(0.5), 14);
  expect(m.evaluate('pFq(a,b,0.5)', { a, b })).toBeCloseTo(Math.exp(0.5), 14);
  expect(() =>
    m.pFq(
      m.matrix([
        [1, 2],
        [3, 4],
      ]),
      b,
      0.5
    )
  ).toThrow(/vector/);
});
