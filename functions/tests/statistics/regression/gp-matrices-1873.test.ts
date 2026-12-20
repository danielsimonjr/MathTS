import { invokeRuntime } from '../../helpers/runtime-call.js';
import { expect, it } from 'vitest';
import {
  evaluate,
  gaussianProcessRegression,
  gpRegression,
  matrix,
  sparse,
} from '../../../dist/index.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

it('fits a Gaussian process to row and column targets and predicts on sparse query rows', () => {
  const X = [[0], [1], [2]];
  const y = [0, 1, 0];
  const query = [[0.5], [1.5]];
  const expected = gaussianProcessRegression(X, y, { noise: 0.001 });
  for (const response of [matrix([y]), sparse(y.map((v) => [v]))]) {
    const model = gpRegression(DenseMatrix.fromArray(X), response, { noise: 0.001 });
    expect(model.predict(sparse(query))).toEqual(expected.predict(query));
    for (const name of ['gpRegression', 'gaussianProcessRegression']) {
      const fitted = invokeRuntime(evaluate, name + '(x,y,opts)', {
        x: matrix(X),
        y: response,
        opts: { noise: 0.001 },
      }) as typeof model;
      expect(fitted.logMarginalLikelihood).toBe(expected.logMarginalLikelihood);
      expect(fitted.predict(matrix(query))).toEqual(expected.predict(query));
    }
  }
});
