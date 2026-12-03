import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches the Decimal precision and sd methods on named and configured BigNumbers', () => {
  const instances = [
    [compat, oracle],
    [compat.create(compat.all, { precision: 8 }), oracle.create(oracle.all, { precision: 8 })],
  ] as const;
  for (const [actual, expected] of instances) {
    for (const input of ['-0', '5000', '1.2500', '-1.25e+35', '1e-35', 'Infinity', 'NaN']) {
      const candidate = actual.bignumber(input);
      const reference = expected.bignumber(input);
      const method = Reflect.get(candidate, 'precision');
      const oracleMethod = Reflect.get(reference, 'precision');
      expect(Reflect.get(candidate, 'sd')).toBe(method);
      expect(Reflect.apply(method, candidate, [])).toBe(Reflect.apply(oracleMethod, reference, []));
      for (const flag of [undefined, false, true, 0, 1]) {
        expect(Reflect.apply(method, candidate, [flag])).toBe(
          Reflect.apply(oracleMethod, reference, [flag])
        );
      }
      for (const flag of [null, 'true', -2, 2]) {
        const message = `[DecimalError] Invalid argument: ${String(flag)}`;
        expect(() => Reflect.apply(method, candidate, [flag])).toThrow(message);
        expect(() => Reflect.apply(oracleMethod, reference, [flag])).toThrow(message);
      }
    }
  }
});
