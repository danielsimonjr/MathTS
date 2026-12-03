import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

it('matches MathJS BigNumber formatting precision validation', () => {
  const instance = compat.create(compat.all);
  const instanceFormat = instance.format as (value: unknown, options: unknown) => string;
  const cases: unknown[] = [-3, -0.5, 0, 0.5, 2, 2.5, NaN, Infinity, 1e9 + 1];
  for (const notation of ['auto', 'fixed', 'exponential', 'engineering', 'hex']) {
    for (const precision of [-1, 0, 0.5, 2, NaN, Infinity, null, '2']) {
      cases.push({ notation, precision });
    }
  }
  function outcome(call: () => string) {
    try {
      return call();
    } catch (error) {
      if (error instanceof Error) return { name: error.name, message: error.message };
      throw error;
    }
  }
  for (const value of ['0.5', '2', 'Infinity', 'NaN']) {
    for (const options of cases) {
      const expected = outcome(() => mathjs.format(mathjs.bignumber(value), options as never));
      expect(outcome(() => compat.format(compat.bignumber(value), options as never))).toEqual(
        expected
      );
      expect(outcome(() => instanceFormat(instance.bignumber(value), options))).toEqual(expected);
    }
  }
});
