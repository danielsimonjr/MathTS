import { it, expect } from 'vitest';
import { cov } from '@danielsimonjr/mathts-statistics/internal/analysis';

it('computes finite covariances when intermediates overflow', () => {
  expect(cov([1e308, 1e308])).toBe(0);
  expect(cov([1e308, -1e308], [1e-308, -1e-308])).toBeCloseTo(2, 14);
  expect(
    cov([
      [1e308, 0],
      [1e308, 1],
    ])
  ).toEqual([
    [0, 0],
    [0, 0.5],
  ]);
});
