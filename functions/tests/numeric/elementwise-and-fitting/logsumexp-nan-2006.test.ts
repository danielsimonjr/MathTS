import { expect, it } from 'vitest';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { evaluate, logsumexp } from '../../../src/index.js';

it.each([[NaN], [NaN, -Infinity], [NaN, Infinity], [1, NaN]])(
  'propagates NaN in logsumexp(%s) through native and expression calls',
  (...samples) => {
    for (const input of [samples, new Float64Array(samples), DenseMatrix.fromArray([samples])]) {
      expect(logsumexp(input)).toBeNaN();
      expect(evaluate('logsumexp(x)', { x: input })).toBeNaN();
    }
  }
);

it('preserves infinite and empty logsumexp results', () => {
  expect(logsumexp([])).toBe(-Infinity);
  expect(logsumexp([-Infinity, -Infinity])).toBe(-Infinity);
  expect(logsumexp([Infinity, 1])).toBe(Infinity);
});
