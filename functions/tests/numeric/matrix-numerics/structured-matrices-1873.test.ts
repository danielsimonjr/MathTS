import { expect, it } from 'vitest';
import * as m from '../../../dist/index.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
it('solves a known tridiagonal system in mixed matrix orientations without altering the coefficients', () => {
  const diag = m.matrix([[2, 2, 2]]),
    off = DenseMatrix.fromArray([[-1, -1]]),
    d = m.sparse([[1], [0], [1]]);
  const expected = m.thomasSolve([-1, -1], [2, 2, 2], [-1, -1], [1, 0, 1]);
  expected.forEach((v) => expect(v).toBeCloseTo(1, 14));
  expect(m.thomasSolve(off, diag, off, d).toArray()).toEqual(expected.map((x) => [x]));
  expect(m.evaluate('thomasSolve(off,diag,off,d)', { off, diag, d })).toEqual(
    m.thomasSolve(off, diag, off, d)
  );
  expect(off.toArray()).toEqual([[-1, -1]]);
});
it('Toeplitz and banded solvers follow the orientation of the right-hand side', () => {
  const d = m.matrix([[1, 0, 1]]),
    c = m.sparse([[2], [-1], [0]]),
    a = m.sparse([
      [2, -1, 0],
      [-1, 2, -1],
      [0, -1, 2],
    ]);
  const ts = m.toeplitzSolve(c, [2, -1, 0], d),
    bs = m.solveBanded(1, 1, a, d);
  for (const solution of [ts, bs])
    (solution.toArray() as number[][])[0].forEach((x) => expect(x).toBeCloseTo(1, 12));
  expect(m.evaluate('toeplitzSolve(c,c,d)', { c, d })).toEqual(ts);
  expect(m.evaluate('solveBanded(1,1,a,d)', { a, d })).toEqual(bs);
});
