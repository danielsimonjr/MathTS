import { expect, it } from 'vitest';
import { DenseMatrix, SparseMatrix } from '@danielsimonjr/mathts-matrix';
import * as m from '../../../dist/index.js';

for (const name of ['setDisjoint', 'setEqual', 'setIsSuperset'] as const) {
  it(
    name + ' compares mixed matrix kinds using native element identities and multiplicities',
    () => {
      for (const b of [
        [2, 1, 2],
        [1, 2],
        [3, 4],
      ]) {
        const a = [1, 2, 2],
          expected = m[name](a, b);
        for (const left of [a, m.matrix([a]), DenseMatrix.fromArray([a])]) {
          for (const right of [
            b,
            m.sparse([b]),
            SparseMatrix.fromDense(DenseMatrix.fromArray([b])),
          ]) {
            expect(m[name](left, right)).toBe(expected);
            expect(m.evaluate(name + '(left,right)', { left, right })).toBe(expected);
          }
        }
      }
    }
  );
}
it('keeps numeric types distinct and includes implicit sparse zeros', () => {
  expect(m.setDisjoint(m.matrix([1n]), [1])).toBe(true);
  expect(m.setDisjoint(m.sparse([[0, 1]]), [0])).toBe(false);
  expect(m.setEqual(m.matrix([1n, 1]), [1, 1])).toBe(false);
});
