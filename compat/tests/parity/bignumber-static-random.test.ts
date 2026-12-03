import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 12, 64])('matches Decimal random range and grid at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision }).BigNumber;
  const expected = Reflect.get(oracle.create(oracle.all, { precision }), 'BigNumber');
  for (const places of [undefined, 1, 7, 8, 25, 80]) {
    const result = actual.random(places);
    const reference = expected.random(places);
    expect(result).toBeInstanceOf(actual);
    expect(result.gte(0) && result.lt(1)).toBe(true);
    expect(reference.gte(0) && reference.lt(1)).toBe(true);
    expect(result.dp()).toBeLessThanOrEqual(places ?? precision);
    expect(reference.dp()).toBeLessThanOrEqual(places ?? precision);
  }
  for (const bad of [null, '7', -1, 0, 0.5, Infinity, NaN, 1e9 + 1]) {
    expect(() => actual.random(bad as number)).toThrow(
      `[DecimalError] Invalid argument: ${String(bad)}`
    );
    expect(() => expected.random(bad)).toThrow(`[DecimalError] Invalid argument: ${String(bad)}`);
  }
});
