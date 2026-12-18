import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches Decimal clamp aliases, bounds validation, and result ownership', () => {
  for (const [actual, expected] of [
    [compat, oracle],
    [compat.create(compat.all, { precision: 8 }), oracle.create(oracle.all, { precision: 8 })],
  ] as const) {
    for (const [input, min, max] of [
      ['3', 1, 2],
      ['0', 1, 2],
      ['0', '-1', 2],
      ['-0', 0, 1],
      ['-1', '-0', 1],
      ['Infinity', 1, 2],
      ['NaN', 1, 2],
      ['0', 1, 'NaN'],
    ] as const) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      const clamp = Reflect.get(candidate, 'clampedTo');
      expect(clamp).toBe(Reflect.get(candidate, 'clamp'));
      const result = Reflect.apply(clamp, candidate, [min, max]) as typeof candidate;
      const expectedResult = Reflect.apply(Reflect.get(reference, 'clampedTo'), reference, [
        min,
        max,
      ]);
      expect(String(result.valueOf())).toBe(String(expectedResult.valueOf()));
      expect(result.constructor).toBe(candidate.constructor);
      expect(result).not.toBe(candidate);
    }
    const candidate = actual.bignumber(2);
    const reference = expected.bignumber(2);
    for (const [args, message] of [
      [[3, '01'], '1'],
      [[3, '-0'], '-0'],
      [['-x', 1], 'x'],
      [['NaN', 'x'], 'x'],
      [[], 'undefined'],
    ] as const) {
      for (const value of [candidate, reference]) {
        expect(() => Reflect.apply(Reflect.get(value, 'clampedTo'), value, args)).toThrow(
          `[DecimalError] Invalid argument: ${message}`
        );
      }
    }
  }
});
