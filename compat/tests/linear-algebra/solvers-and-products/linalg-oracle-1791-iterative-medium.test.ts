/**
 * #1791 and #1843 (rows 2 to 5) — the linear algebra of the compat instance against the real
 * mathjs 15.3.0: the iterative functions on the matrices of size 4 and 5. The rendering, the fixtures and the case lists are in
 * `helpers/linalg-oracle-1791.ts`; the iterative functions and the instance config have
 * their own files, so that each file stays within the time of one test worker.
 */
import { describe, expect, it } from 'vitest';
import {
  expectParity,
  iterativeCases,
  sweep,
  useSeededRandom,
} from '../../helpers/linalg-oracle-1791.js';

useSeededRandom();

describe('the iterative functions on matrices of size 4 and 5 equal mathjs 15.3.0 (#1791)', () => {
  it('eigs, schur, sqrtm, expm, pinv, the 2-norm, lyap and sylvester', () => {
    expectParity(iterativeCases((fixture) => fixture.size === 4 || fixture.size === 5));
  }, 240_000);

  it('compares more than 200 calls with the oracle', () => {
    expect(sweep.comparisons).toBeGreaterThan(200);
  });
});
