import { it, expect } from 'vitest';
import { lensSpaceTriangulation, poincareSphere } from '../../topology/src/index.js';
import {
  pairedTuraevViro,
  lensSpaceWRT,
  fibonacciCategory,
  isingCategory,
  cyclicCategory,
} from '../../fusion/src/index.js';

it('agrees with the surgery norm square on branched lens triangulations', () => {
  for (const m of [fibonacciCategory(), isingCategory(), cyclicCategory(2), cyclicCategory(3)]) {
    for (const [p, q] of [
      [1, 1],
      [2, 1],
      [3, 1],
      [5, 2],
      [7, 2],
    ]) {
      const tv = pairedTuraevViro(m, lensSpaceTriangulation(p, q));
      const w = lensSpaceWRT(m, p, q);
      expect(tv.equals(w.mul(w.conjugate()))).toBe(true);
    }
  }
}, 30000);
it('rejects non-order-preserving identifications', () => {
  expect(() => pairedTuraevViro(fibonacciCategory(), poincareSphere())).toThrow(/branched/);
});
