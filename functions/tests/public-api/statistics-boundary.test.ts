import { expect, it } from 'vitest';
import * as stats from '@danielsimonjr/mathts-statistics';
import { acceleration, sortF64JS } from '@danielsimonjr/mathts-statistics/internal/analysis';

it('uses standalone statistics until the functions entry registers host acceleration', async () => {
  expect(acceleration.sort).toBe(sortF64JS);
  expect(acceleration.polyFit).toBeUndefined();
  expect(stats.median([4, 1, 3])).toBe(3);

  const host = await import('@danielsimonjr/mathts-functions');
  expect(host.RankedMax).toBe(stats.RankedMax);
  expect(acceleration.sort).not.toBe(sortF64JS);
  expect(Array.from(acceleration.sort(Float64Array.of(3, 1, 2)))).toEqual([1, 2, 3]);
  expect(acceleration.polyFit).toBeTypeOf('function');
  expect(acceleration.polyFitWithOptions).toBeTypeOf('function');
  expect(Number.isFinite(acceleration.polyFitThreshold)).toBe(true);
});

it('keeps all ordered reductions available to compat consumers', async () => {
  const helpers = await import('@danielsimonjr/mathts-functions/internal/ordered-reductions');
  const nested = [1, [2, 3]];
  expect(helpers.countNumberLeaves(nested)).toBe(3);
  expect(helpers.foldNumberLeaves(nested, (a, b) => a - b)).toBe(-4);
  expect(helpers.sumNumberLeaves(nested)).toBe(6);
  expect(helpers.productNumberLeaves(nested)).toBe(6);
  expect(helpers.orderedSquaredDeviations([1, 2, 3])).toBe(2);
});
