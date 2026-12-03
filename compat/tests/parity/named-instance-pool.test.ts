import { expect, it } from 'vitest';
import { sweepPool } from './sweep.js';

it('matches the default instance across the shared named function surface', () => {
  const { arities, labels } = sweepPool({ named: true });
  expect(arities.size).toBeGreaterThanOrEqual(338);
  expect([...labels].sort()).toEqual([]);
}, 600_000);
