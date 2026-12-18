import { expect, it } from 'vitest';
import { bsplineFit, bsplineEval, evaluate, matrix, sparse } from '../../../dist/index.js';
it('round trips a linear spline through matrix samples, scope and queries', () => {
  const x = matrix([[0, 1, 2]]),
    y = sparse([[1], [3], [5]]);
  const tck = bsplineFit(x, y, { k: 1 });
  expect(bsplineEval(tck, 0.5)).toBe(2);
  const q = sparse([[0.5], [1.5]]);
  expect(bsplineEval(tck, q)).toEqual(sparse([[2], [4]]));
  expect(evaluate('bsplineEval(bsplineFit(x,y,o),q)', { x, y, o: { k: 1 }, q })).toEqual(
    sparse([[2], [4]])
  );
  expect(evaluate('bsplineEval({t:[0,0,1,1],c:[1,3],k:1},0.5)')).toBe(2);
});
