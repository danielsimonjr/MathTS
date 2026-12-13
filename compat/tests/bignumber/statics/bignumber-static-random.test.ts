import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it, vi } from 'vitest';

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

it('selects the platform random source only for the constructor that enables crypto', () => {
  const configured = compat.create(compat.all).BigNumber;
  const isolated = compat.create(compat.all).BigNumber;
  const expected = Reflect.get(oracle.create(oracle.all), 'BigNumber');
  expect(configured.crypto).toBe(expected.crypto);

  const draws = vi.spyOn(globalThis.crypto, 'getRandomValues');
  try {
    configured.crypto = true;
    expected.crypto = true;
    const result = configured.random(17);
    expect(draws).toHaveBeenCalledTimes(3);
    expect(result).toBeInstanceOf(configured);
    expect(result.gte(0) && result.lt(1)).toBe(true);
    expect(result.dp()).toBeLessThanOrEqual(17);
    expect(expected.random(17).dp()).toBeLessThanOrEqual(17);

    draws.mockClear();
    expect(isolated.crypto).toBe(false);
    isolated.random(17);
    expect(draws).not.toHaveBeenCalled();

    const initial = compat.BigNumber.crypto;
    try {
      compat.BigNumber.crypto = true;
      expect(compat.create(compat.all).BigNumber.crypto).toBe(false);
    } finally {
      compat.BigNumber.crypto = initial;
    }
  } finally {
    draws.mockRestore();
  }
});

it('reports the Decimal error when crypto was requested without a platform provider', () => {
  const Decimal = compat.create(compat.all).BigNumber;
  Decimal.crypto = true;
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'crypto')!;
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true });
  try {
    expect(() => Decimal.random(3)).toThrow('[DecimalError] crypto unavailable');
  } finally {
    Object.defineProperty(globalThis, 'crypto', descriptor);
  }
});
