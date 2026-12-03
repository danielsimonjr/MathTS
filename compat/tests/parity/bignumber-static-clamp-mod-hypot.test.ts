import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it.each([3, 8, 64])('matches Decimal clamp, mod and hypot at precision %d', (precision) => {
  const actual = compat.create(compat.all, { precision }).BigNumber;
  const expected = Reflect.get(oracle.create(oracle.all, { precision }), 'BigNumber');
  const values = ['-Infinity', '-7.25137', '-0', '0', '2.7234', 'Infinity', 'NaN'];
  const cases = {
    clamp: values.flatMap((value) =>
      values.flatMap((lower) => values.map((upper) => [value, lower, upper]))
    ),
    mod: values.flatMap((value) => values.map((divisor) => [value, divisor])),
    hypot: [
      [],
      ['-0'],
      ['3', '4'],
      ['-0.17', '0.035', '18.36'],
      ['1e+1000', '-1e+1000'],
      ['1e-1000', '1e-1000'],
      ...values.flatMap((x) => values.map((y) => [x, y])),
    ],
  };
  for (const [method, inputs] of Object.entries(cases)) {
    for (const args of inputs) {
      const call = () => Reflect.get(actual, method).apply(actual, args);
      let reference: { valueOf(): string };
      try {
        reference = Reflect.get(expected, method).apply(expected, args);
      } catch (error) {
        expect(call, `${method}(${args})`).toThrow((error as Error).message);
        continue;
      }
      const value = call();
      expect(value.valueOf(), `${method}(${args})`).toBe(reference.valueOf());
      expect(value).toBeInstanceOf(actual);
    }
  }
});
